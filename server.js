const http = require('http');
const setuzoku = require('./db');


const server = http.createServer(function(req, res) {
    const yuuaaru = new URL(req.url, 'http://localhost:3000');
    const bangou = yuuaaru.searchParams.get('id');
    res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'});

    // フォームから送信されたユーザーをデータベースに追加する
    if (req.method === 'POST' && yuuaaru.pathname === '/add') {
        let deeta = '';

        req.on('data', function(kakera) {
            deeta += kakera;
        });

        req.on('end', function() {
            const atai = new URLSearchParams(deeta);
            const namae = atai.get('namae');
            const meeru = atai.get('meeru');
            const sql = 'INSERT INTO users (name, email) VALUES (?, ?)';

            setuzoku.query(sql, [namae, meeru], function(err, kekka) {
                if (err) {
                    res.end('<p>データベースエラー' + err.message + '</p>');
                    return;
                }
                console.log('追加したID:', kekka.insertId);
                res.end('<p>追加しました</p><p><a href="/">一覧へ</a></p>');
            });
        });
        return;
    }

    // /new にアクセスした場合、ユーザー追加フォームを表示する
    if (yuuaaru.pathname === '/new') {
        res.end('<h1>ユーザー追加</h1>' +
            '<form action="/add" method="post">' +
            '名前 <input name="namae"><br>' +
            'メール <input name="meeru"><br>' +
            '<button>追加</button>' +
            '</form>');
        return;
    }

    // /shousai?id=1 のようにアクセスした場合、id=1 のユーザー情報を表示する
    if (yuuaaru.pathname === '/shousai') {
        setuzoku.query('SELECT * FROM users WHERE id = ?', [bangou], function(err, results) {
            if (err) {
                res.end('<p>データベースエラー' + err.message + '</p>');
                return;
            }
            if (results.length > 0) {
                const user = results[0];
                res.end('<p>ID: ' + user.id + '</p>' +
                    '<p>名前: ' + user.name + '</p>' +
                    '<p>メール: ' + user.email + '</p>' +
                    '<p>作成日: ' + user.created_at + '</p>' +
                    '<p><a href="/">一覧に戻る</a></p>');
            } else {
                res.end('<p>該当するユーザーが見つかりません。</p><p><a href="/">一覧に戻る</a></p>');
            }
        });
        return;
    }

    // 一覧
    const zenkensql = 'SELECT COUNT(*) AS count FROM users';
    setuzoku.query(zenkensql, function(err, kensuu) {
        if (err) {
            res.end('<p>データベースエラー' + err.message + '</p>');
            return;
        }
        setuzoku.query('SELECT * FROM users ORDER BY id', function(err, results) {
            if (err) {
                res.end('<p>データベースエラー' + err.message + '</p>');
                return;
            }
            let hyou = '<form action="/new" method="get">' +
                '<button type="submit">ユーザー追加</button>' +
                '</form>' +
                '<p>全件数: ' + kensuu[0].count + '</p>';
            hyou += '<table border="1">' +
            '<tr><th>ID</th><th>名前</th><th>メール</th></tr>';
            results.forEach(function(gyou) {
                hyou += '<tr><td>' + gyou.id + '</td><td><a href="/shousai?id=' + gyou.id + '">' + gyou.name + '</a></td><td>' + gyou.email + '</td></tr>';
            });
            hyou += '</table>';
            res.end(hyou);
        });
    });
});

server.listen(3000, function() {
    console.log('http://localhost:3000/');
})
