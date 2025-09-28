# 🧠 AI Schema Builder — запуск на локальной машине

## 📦 Требования
- Docker
- Docker Compose

---

## 🧱 Сборка образов

Выполните команду:
```bash
docker-compose build
```

---

## 🚀 Запуск проекта

### 🔐 Перед запуском необходимо указать ключ GPT
Переменная `MTS_GPT_SECRET` должна содержать ваш GPT API-ключ от MTS GPT.

В зависимости от вашей ОС, используйте соответствующую команду:

### ✅ Linux / macOS (bash/zsh)
```bash
MTS_GPT_SECRET=sk-ваш-секрет docker-compose up --build
```

### ✅ Windows (PowerShell)
```powershell
$env:MTS_GPT_SECRET="sk-ваш-секрет"; docker-compose up --build
```

### ✅ Windows (cmd.exe)
```cmd
set MTS_GPT_SECRET=sk-ваш-секрет && docker-compose up --build
```

> Замените `sk-ваш-секрет` на ваш фактический GPT-ключ

В нашем случаем MTS_GPT_SECRET=sk-KNo006G2a48UVE3IxFlQEQ (по проекту)

---

## 🌐 Открытие в браузере

Перейдите в браузере по адресу:
```
http://localhost:3000
```

---

## ✅ Проверка работы

1. Откройте проект в браузере
2. Отправьте тестовое сообщение в чат

---

