-- 旧版の初期ATK（10〜300）を10〜150に移行する。ID・名前・他の能力は保持する。
-- 実行前にアプリを止め、旧版の計算式で新規登録されない状態にする。
USE nanbato;

-- generateStats.js と同じ式で、召喚数字ごとにATKだけを再計算する。
-- 150 - 10 + 1 = 141。ハッシュ先頭8桁を16進から整数へ変換する。
UPDATE monsters
SET atk = MOD(CAST(CONV(LEFT(SHA2(CONCAT(seed, ':atk'), 256), 8), 16, 10) AS UNSIGNED), 141) + 10
WHERE id > 0;

-- 旧版の制約がある場合だけ差し替える。新規DBや移行済みDBでは変更しない。
SET @atk_seiyaku_bun = IF(
    EXISTS(
        SELECT 1 FROM information_schema.TABLE_CONSTRAINTS AS t
        JOIN information_schema.CHECK_CONSTRAINTS AS c
            ON c.CONSTRAINT_SCHEMA = t.CONSTRAINT_SCHEMA AND c.CONSTRAINT_NAME = t.CONSTRAINT_NAME
        WHERE t.CONSTRAINT_SCHEMA = DATABASE() AND t.TABLE_NAME = 'monsters'
            AND t.CONSTRAINT_NAME = 'monsters_chk_4'
            AND c.CHECK_CLAUSE LIKE '%`atk`%300%'
    ),
    'ALTER TABLE monsters DROP CHECK monsters_chk_4, ADD CONSTRAINT monsters_atk_hani CHECK (atk BETWEEN 10 AND 150)',
    'SELECT 1'
);
PREPARE atk_seiyaku_koshin FROM @atk_seiyaku_bun;
EXECUTE atk_seiyaku_koshin;
DEALLOCATE PREPARE atk_seiyaku_koshin;
