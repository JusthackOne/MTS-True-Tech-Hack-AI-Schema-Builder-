import { useEffect } from "react";
import { useUserStore } from "@/shared/store/userStore";
import { v4 as uuidv4, validate as isUUID } from "uuid";
import { createClient, getClient } from "@/shared/api/clientApi";

export function useInitUserId() {
  const { userId, setUserId } = useUserStore();

  useEffect(() => {
    const init = async () => {
      let finalId = userId;

      // 1. Если нет в Zustand — берём из localStorage (где zustand persist кладёт userId)
      if (!finalId) {
        try {
          const raw = localStorage.getItem("user-storage");
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed.state?.userId && isUUID(parsed.state.userId)) {
              finalId = parsed.state.userId;
              setUserId(finalId);
            }
          }
        } catch (e) {
          console.warn("Ошибка при чтении user-storage:", e);
        }
      }

      // 2. Проверяем, есть ли такой клиент в БД
      if (finalId) {
        try {
          await getClient(finalId);
          return;
        } catch {
          console.warn("Клиент не найден на бэке, создаём нового...");
        }
      }

      // 3. Создаём нового клиента
      const newId = uuidv4();
      try {
        await createClient(newId);
        setUserId(newId);
      } catch (err) {
        console.error("Ошибка создания клиента:", err);
      }
    };

    init();
  }, [userId, setUserId]);
}
