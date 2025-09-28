import jsonpatch
from fastapi import APIRouter, HTTPException, Depends, Query
from app.models.db_models import *
from app.models.schemas import *
from typing import List

router = APIRouter()


# получение workflow по id чата
@router.get("/v1/chats/{chat_id}/workflow", response_model=WorkflowOut)
def get_workflow_by_chat(chat_id: str, db: Session = Depends(get_db)):
    workflow = (
        db.query(WorkflowDefinition)
        .filter(WorkflowDefinition.chat_id == chat_id)
        .first()
    )
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return {
        "workflow_id": workflow.id,
        "version": workflow.current_version,
        "specification": workflow.specification,
        "updated_at": workflow.updated_at,
    }


@router.get("/v1/workflows/{workflow_id}/revisions", response_model=List[RevisionOut])
def get_workflow_revisions(workflow_id: str, db: Session = Depends(get_db)):
    if workflow_id == "0":
        return []  # Возвращаем корректный пустой список

    revisions = (
        db.query(WorkflowRevision)
        .filter(WorkflowRevision.workflow_id == workflow_id)
        .order_by(WorkflowRevision.version.desc())
        .all()
    )
    return revisions


@router.get(
    "/v1/workflows/{workflow_id}/revisions/{version}", response_model=RevisionOut
)
def get_specific_revision(
    workflow_id: str, version: int, db: Session = Depends(get_db)
):
    if workflow_id == "0":
        return []  # Возвращаем корректный пустой список

    revision = (
        db.query(WorkflowRevision)
        .filter(
            WorkflowRevision.workflow_id == workflow_id,
            WorkflowRevision.version == version,
        )
        .first()
    )
    if not revision:
        raise HTTPException(status_code=404, detail="Revision not found")
    return revision


@router.get("/v1/workflows/{workflow_id}/editor-view")
def get_editor_view(
    workflow_id: str, highlightDiff: bool = Query(False), db: Session = Depends(get_db)
):
    wf = (
        db.query(WorkflowDefinition)
        .filter(WorkflowDefinition.id == workflow_id)
        .first()
    )
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")

    data = {"specification": wf.specification, "version": wf.current_version}

    if highlightDiff and wf.current_version > 1:
        rev = (
            db.query(WorkflowRevision)
            .filter(
                WorkflowRevision.workflow_id == workflow_id,
                WorkflowRevision.version == wf.current_version,
            )
            .first()
        )

        if rev:
            data.update(
                {
                    "diff_format": rev.patch_format,
                    "diff": rev.patch_body,
                    "changed_paths": rev.changed_paths,
                }
            )

    return {"status": "success", "data": data}


@router.get("/v1/workflows/{workflow_id}/diff", response_model=DiffResponse)
def get_diff_between_versions(
    workflow_id: str,
    from_version: int = Query(...),
    to_version: int = Query(...),
    db: Session = Depends(get_db),
):
    if from_version >= to_version:
        raise HTTPException(status_code=400, detail="from_version must be < to_version")

    revs_from = (
        db.query(WorkflowRevision)
        .filter(
            WorkflowRevision.workflow_id == workflow_id,
            WorkflowRevision.version <= from_version,
        )
        .order_by(WorkflowRevision.version)
        .all()
    )

    revs_to = (
        db.query(WorkflowRevision)
        .filter(
            WorkflowRevision.workflow_id == workflow_id,
            WorkflowRevision.version <= to_version,
        )
        .order_by(WorkflowRevision.version)
        .all()
    )

    if not revs_from or not revs_to:
        raise HTTPException(status_code=404, detail="One of the versions not found")

    from_spec = apply_patch_chain(revs_from)
    to_spec = apply_patch_chain(revs_to)

    try:
        diff = jsonpatch.make_patch(from_spec, to_spec).patch
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to calculate diff: {e}")

    changed_paths = [op["path"] for op in diff if "path" in op]

    return {
        "from_version": from_version,
        "to_version": to_version,
        "diff_format": "jsonpatch",
        "diff": diff,
        "changed_paths": changed_paths,
    }


def apply_patch_chain(revisions: List[WorkflowRevision]) -> dict:
    spec = {}

    for rev in revisions:
        if rev.patch_format == "jsonpatch":
            try:
                for op in rev.patch_body:
                    if op["op"] in {"add", "replace"} and isinstance(op["path"], str):
                        path_parts = op["path"].strip("/").split("/")
                        current = spec

                        for part in path_parts[:-1]:
                            # Если текущий уровень — список
                            if isinstance(current, list):
                                index = int(part)
                                while len(current) <= index:
                                    current.append({})
                                current = current[index]
                            else:
                                if part.isdigit():
                                    part_key = int(part)
                                    if part_key not in current:
                                        current[part_key] = {}
                                    current = current[part_key]
                                else:
                                    if part not in current or not isinstance(
                                        current[part], (dict, list)
                                    ):
                                        current[part] = {}
                                    current = current[part]

                patch = jsonpatch.JsonPatch(rev.patch_body)
                spec = patch.apply(spec)

            except Exception as e:
                raise HTTPException(
                    status_code=400, detail=f"Failed to apply jsonpatch: {e}"
                )

        elif rev.patch_format == "merge":
            if not isinstance(rev.patch_body, dict):
                raise HTTPException(
                    status_code=400, detail="Invalid merge patch_body format"
                )
            spec.update(rev.patch_body)

        else:
            raise HTTPException(status_code=400, detail="Unknown patch format")

    return spec


@router.get("/v1/workflows/{workflow_id}/build")
def build_workflow_specification(
    workflow_id: str, version: int = Query(None), db: Session = Depends(get_db)
):
    revisions = (
        db.query(WorkflowRevision)
        .filter(WorkflowRevision.workflow_id == workflow_id)
        .order_by(WorkflowRevision.version.asc())
        .all()
    )

    if not revisions:
        raise HTTPException(status_code=404, detail="Workflow revisions not found")

    if version is None:
        version = revisions[-1].version

    spec = {}

    for rev in revisions:
        if rev.version > version:
            break

        if rev.patch_format == "jsonpatch":
            try:
                # Автосоздание вложенных объектов по каждому path
                for op in rev.patch_body:
                    if op["op"] in {"add", "replace"} and isinstance(op["path"], str):
                        path_parts = op["path"].strip("/").split("/")
                        current = spec
                        for part in path_parts[:-1]:  # до последнего элемента
                            # Если числовой индекс — это массив
                            if part.isdigit():
                                part = int(part)
                                if not isinstance(current, list):
                                    current = []
                            if isinstance(current, list):
                                # расширяем список при необходимости
                                while len(current) <= part:
                                    current.append({})
                                current = current[part]
                            else:
                                if part not in current or not isinstance(
                                    current[part], (dict, list)
                                ):
                                    current[part] = {}
                                current = current[part]

                patch = jsonpatch.JsonPatch(rev.patch_body)
                spec = patch.apply(spec)

            except Exception as e:
                raise HTTPException(
                    status_code=422,
                    detail=f"Ошибка применения патча версии {rev.version}: {e}",
                )

    return {"workflow_id": workflow_id, "version": version, "specification": spec}
