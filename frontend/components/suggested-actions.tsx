"use client";

import { motion } from "framer-motion";
import { Button } from "./ui/button";
import { memo } from "react";
import { UseChatHelpers } from "@ai-sdk/react";

interface SuggestedActionsProps {
  chatId: string;
  append: UseChatHelpers["append"];
}

function PureSuggestedActions({ chatId, append }: SuggestedActionsProps) {
  const suggestedActions = [
    {
      title: "Добавить шаг авторизации",
      label: "с методом POST",
      action:
        "Добавь шаг авторизации под именем auth, тип REST_CALL, метод POST, url https://example.com/auth, с параметрами login и password",
    },
    {
      title: "Изменить метод у шага getUsers",
      label: "на POST",
      action: "Измени метод у шага getUsers с GET на POST",
    },
    {
      title: "Переименовать шаг",
      label: "getOrders → fetchOrders",
      action: "Переименуй шаг getOrders в fetchOrders. Не меняй содержимое шага.",
    },
    {
      title: "Удалить временный шаг",
      label: "tempStep из схемы",
      action: "Удалить шаг tempStep из схемы. Убедись, что он больше не используется в других шагах.",
    },
  ];

  return (
    <div data-testid="suggested-actions" className="grid sm:grid-cols-2 gap-2 w-full">
      {suggestedActions.map((suggestedAction, index) => (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ delay: 0.05 * index }}
          key={`suggested-action-${suggestedAction.title}-${index}`}
          className={index > 1 ? "hidden sm:block" : "block"}
        >
          <Button
            variant="ghost"
            onClick={async () => {
              window.history.replaceState({}, "", `/chat/${chatId}`);

              append({
                role: "user",
                content: suggestedAction.action,
              });
            }}
            className="text-left border rounded-xl px-4 py-3.5 text-sm flex-1 gap-1 sm:flex-col w-full h-auto justify-start items-start"
          >
            <span className="font-medium">{suggestedAction.title}</span>
            <span className="text-muted-foreground">{suggestedAction.label}</span>
          </Button>
        </motion.div>
      ))}
    </div>
  );
}

export const SuggestedActions = memo(PureSuggestedActions, () => true);
