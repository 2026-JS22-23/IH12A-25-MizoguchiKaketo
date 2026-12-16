-- ナンバトの所持モンスター用DB。再実行しても既存データを消さない。
CREATE DATABASE IF NOT EXISTS nanbato CHARACTER SET utf8mb4;
USE nanbato;

-- 同じ名前・召喚数字を登録できる。モンスターの個体識別には id を使う。
CREATE TABLE IF NOT EXISTS monsters (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(20) NOT NULL
        CHECK (CHAR_LENGTH(TRIM(name)) >= 1 AND name NOT REGEXP '[[:digit:]]'),
    -- VARCHAR で先頭の 0 を保持し、照合順序の幅の違いを無視しない。
    seed VARCHAR(10) COLLATE utf8mb4_bin NOT NULL CHECK (seed REGEXP '^[0-9]{1,10}$'),
    hp INT NOT NULL CHECK (hp BETWEEN 10 AND 1000),
    atk INT NOT NULL CONSTRAINT monsters_atk_hani CHECK (atk BETWEEN 10 AND 150),
    up INT NOT NULL CHECK (up BETWEEN 10 AND 200),
    def INT NOT NULL CHECK (def BETWEEN 0 AND 100),
    spd INT NOT NULL CHECK (spd BETWEEN 0 AND 100)
) CHARACTER SET utf8mb4;
