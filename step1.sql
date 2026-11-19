-- データベースを作成して選択する
CREATE DATABASE IF NOT EXISTS myapp_db CHARACTER SET utf8mb4;
USE myapp_db;

-- usersテーブルを作成する
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- テスト用データを入れる（同じメールアドレスがある場合は追加しない）
INSERT INTO users (name, email)
SELECT '山田太郎', 'yamada@example.com'
WHERE NOT EXISTS (
  SELECT 1 FROM users WHERE email = 'yamada@example.com'
);

INSERT INTO users (name, email)
SELECT '鈴木花子', 'suzuki@example.com'
WHERE NOT EXISTS (
  SELECT 1 FROM users WHERE email = 'suzuki@example.com'
);

-- 追加のテスト用データ（同じメールアドレスがある場合は追加しない）
INSERT INTO users (name, email)
SELECT t.name, t.email
FROM (
  SELECT '佐藤一郎' AS name, 'sato@example.com' AS email
  UNION ALL SELECT '高橋美咲', 'takahashi@example.com'
  UNION ALL SELECT '田中健太', 'tanaka@example.com'
  UNION ALL SELECT '伊藤さくら', 'ito@example.com'
  UNION ALL SELECT '渡辺翔', 'watanabe@example.com'
  UNION ALL SELECT '中村結衣', 'nakamura@example.com'
  UNION ALL SELECT '小林大輔', 'kobayashi@example.com'
  UNION ALL SELECT '加藤真由', 'kato@example.com'
) AS t
WHERE NOT EXISTS (
  SELECT 1 FROM users WHERE users.email = t.email
);

-- 10件入っているか確認する
SELECT * FROM users;
