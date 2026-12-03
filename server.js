const http = require('http');
const setuzoku = require('./db');


const server = http.createServer(function(req, res) {
    const yuuaaru = new URL(req.url, 'http://localhost:3000');
    const bangou = yuuaaru.searchParams.get('id');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');

    // 一覧から送信されたユーザーを削除する
    if (req.method === 'POST' && yuuaaru.pathname === '/delete') {
        let deeta = '';

        req.on('data', function(kakera) {
            deeta += kakera;
        });

        req.on('end', function() {
            const atai = new URLSearchParams(deeta);
            const sakujobangouichiran = atai.getAll('id');

            if (sakujobangouichiran.length === 0) {
                res.statusCode = 400;
                res.end('<p>削除するユーザーを選択してください。</p><p><a href="/users">一覧に戻る</a></p>');
                return;
            }

            const hatena = sakujobangouichiran.map(function() {
                return '?';
            }).join(', ');
            const sakujobun = 'DELETE FROM users WHERE id IN (' + hatena + ')';

            setuzoku.query(sakujobun, sakujobangouichiran, function(machigai, kekka) {
                if (machigai) {
                    res.end('<p>データベースエラー' + machigai.message + '</p>');
                    return;
                }
                if (kekka.affectedRows === 0) {
                    res.end('<p>該当するユーザーが見つかりません。</p><p><a href="/users">一覧に戻る</a></p>');
                    return;
                }

                console.log('削除した件数:', kekka.affectedRows);
                res.writeHead(302, {'Location': '/users'});
                res.end();
            });
        });
        return;
    }

    // 編集フォームから送信されたユーザー情報を更新する
    if (req.method === 'POST' && yuuaaru.pathname === '/update') {
        let deeta = '';

        req.on('data', function(kakera) {
            deeta += kakera;
        });

        req.on('end', function() {
            const atai = new URLSearchParams(deeta);
            const id = atai.get('id');
            const namae = atai.get('namae');
            const meeru = atai.get('meeru');
            console.log('ID:', id, '名前:', namae, 'メール:', meeru);

            const sql = 'UPDATE users SET name = ?, email = ? WHERE id = ?';

            setuzoku.query(sql, [namae, meeru, id], function(err, kekka) {
                if (err) {
                    res.end('<p>データベースエラー' + err.message + '</p>');
                    return;
                }
                if (kekka.affectedRows === 0) {
                    res.end('<p>該当するユーザーが見つかりません。</p><p><a href="/">一覧に戻る</a></p>');
                    return;
                }
                console.log('更新した件数:', kekka.affectedRows);
                res.writeHead(302, {'Location': '/users'});
                res.end();
            });
        });
        return;
    }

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

    // /edit?id=1 のようにアクセスした場合、ユーザー編集フォームを表示する
    if (req.method === 'GET' && yuuaaru.pathname === '/edit') {
        const sql = 'SELECT * FROM users WHERE id = ?';

        setuzoku.query(sql, [bangou], function(err, results) {
            if (err) {
                res.end('<p>データベースエラー' + err.message + '</p>');
                return;
            }
            if (results.length === 0) {
                res.end('<p>該当するユーザーが見つかりません。</p><p><a href="/">一覧に戻る</a></p>');
                return;
            }

            const user = results[0];
            const foomu = '<h1>ユーザー編集</h1>' +
                '<form id="henshuuFoomu" method="post">' +
                '<input type="hidden" name="id" value="' + user.id + '">' +
                '名前 <input name="namae" value="' + user.name + '"><br>' +
                'メール <input name="meeru" value="' + user.email + '"><br>' +
                '<button type="button" onclick="koushinSuru()">更新</button>' +
                '<button type="button" onclick="sakujoSuru()">削除</button>' +
                '</form>' +
                '<p><a href="/">一覧に戻る</a></p>' +
                '<script>' +
                'function koushinSuru() {' +
                'const foomu = document.getElementById("henshuuFoomu");' +
                'foomu.action = "/update";' +
                'foomu.submit();' +
                '}' +
                'function sakujoSuru() {' +
                'if (!confirm("このユーザーを削除しますか？")) {' +
                'return;' +
                '}' +
                'const foomu = document.getElementById("henshuuFoomu");' +
                'foomu.action = "/delete";' +
                'foomu.submit();' +
                '}' +
                '</script>';
            res.end(foomu);
        });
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
                    '<p><a href="/edit?id=' + user.id + '">編集</a></p>' +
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
            hyou += '<form action="/delete" method="post" ' +
                'onsubmit="return sakujoKakunin(this)">' +
                '<table border="1">' +
                '<tr><th>ID</th><th>名前</th><th>メール</th><th>選択</th></tr>';
            results.forEach(function(gyou) {
                hyou += '<tr><td>' + gyou.id + '</td>' +
                    '<td><a href="/edit?id=' + gyou.id + '">' + gyou.name + '</a></td>' +
                    '<td>' + gyou.email + '</td>' +
                    '<td><input type="checkbox" name="id" value="' + gyou.id + '"></td></tr>';
            });
            hyou += '</table>' +
                '<button type="submit">選択したユーザーを削除</button>' +
                '</form>' +
                '<script>' +
                'function sakujoKakunin(foomu) {' +
                'const sentakusu = foomu.querySelectorAll(\'input[name="id"]:checked\').length;' +
                'if (sentakusu === 0) {' +
                'alert(\'削除するユーザーを選択してください。\');' +
                'return false;' +
                '}' +
                'return confirm(sentakusu + \'件のユーザーを削除しますか？\');' +
                '}' +
                '</script>';
            res.end(hyou);
        });
    });
});

server.listen(3000, function() {
    console.log('http://localhost:3000/');
})
