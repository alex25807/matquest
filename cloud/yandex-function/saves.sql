-- Выполнить один раз в консоли YDB (Query / SQL).
-- Таблица отдельная от Neon English (`saves`), чтобы можно было
-- переиспользовать ту же serverless-базу `neon-english`.
CREATE TABLE matquest_saves (
    user_id Utf8 NOT NULL,
    save_rev Uint64,
    state_json Utf8,
    updated_at Timestamp,
    PRIMARY KEY (user_id)
);
