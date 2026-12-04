-- Структура бази. Виконується один раз — під час першого створення тому з даними.
CREATE TABLE items (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        VARCHAR(100) NOT NULL CHECK (char_length(btrim(name)) > 0),
    description VARCHAR(1000) NOT NULL DEFAULT '',
    -- ім'я файлу фото в директорії фото і його тип; NULL, якщо фото ще немає
    photo_file  VARCHAR(100) UNIQUE,
    photo_type  VARCHAR(20) CHECK (photo_type IN ('image/jpeg', 'image/png', 'image/gif', 'image/webp')),
    -- або є і файл, і тип, або немає жодного
    CHECK ((photo_file IS NULL) = (photo_type IS NULL))
);
