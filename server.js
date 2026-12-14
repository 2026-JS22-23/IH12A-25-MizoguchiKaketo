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

    // /delete?id=1 のようにアクセスした場合、削除確認画面を表示する
    if (req.method === 'GET' && yuuaaru.pathname === '/delete') {
        const kensakubun = 'SELECT * FROM users WHERE id = ?';

        setuzoku.query(kensakubun, [bangou], function(machigai, kekka) {
            if (machigai) {
                res.end('<p>データベースエラー' + machigai.message + '</p>');
                return;
            }
            if (kekka.length === 0) {
                res.end('<p>該当するユーザーが見つかりません。</p>' +
                    '<p><a href="/users">一覧に戻る</a></p>');
                return;
            }

            const yuzaa = kekka[0];
            const kakunin = '<h2>' + yuzaa.name + ' を削除しますか？</h2>' +
                '<form method="post" action="/delete">' +
                '<input type="hidden" name="id" value="' + yuzaa.id + '">' +
                '<button type="submit">削除</button> ' +
                '<a href="/users">キャンセル</a>' +
                '</form>';
            res.end(kakunin);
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
            const namae = (atai.get('namae') || '').trim();
            const meeru = (atai.get('meeru') || '').trim();
            console.log('ID:', id, '名前:', namae, 'メール:', meeru);

            if (namae === '' || meeru === '') {
                res.statusCode = 400;
                res.end('<p>名前とメールを入力してください。</p>' +
                    '<p><a href="/edit?id=' + id + '">編集画面に戻る</a></p>');
                return;
            }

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
            const namae = (atai.get('namae') || '').trim();
            const meeru = (atai.get('meeru') || '').trim();

            if (namae === '' || meeru === '') {
                res.statusCode = 400;
                res.end('<p>名前とメールを入力してください。</p>' +
                    '<p><a href="/new">追加画面に戻る</a></p>');
                return;
            }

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
            '名前 <input name="namae" required><br>' +
            'メール <input name="meeru" required><br>' +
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
                '名前 <input name="namae" value="' + user.name + '" required><br>' +
                'メール <input name="meeru" value="' + user.email + '" required><br>' +
                '<button type="button" onclick="koushinSuru()">更新</button>' +
                '<button type="button" onclick="sakujoSuru()">削除</button>' +
                '</form>' +
                '<p><a href="/">一覧に戻る</a></p>' +
                '<script>' +
                'function koushinSuru() {' +
                'const foomu = document.getElementById("henshuuFoomu");' +
                'foomu.action = "/update";' +
                'foomu.requestSubmit();' +
                '}' +
                'function sakujoSuru() {' +
                'const foomu = document.getElementById("henshuuFoomu");' +
                'const bangou = foomu.elements.id.value;' +
                'window.location.href = "/delete?id=" + encodeURIComponent(bangou);' +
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
                '<tr><th>ID</th><th>名前</th><th>メール</th><th>選択</th><th>操作</th></tr>';
            results.forEach(function(gyou) {
                hyou += '<tr><td>' + gyou.id + '</td>' +
                    '<td><a href="/edit?id=' + gyou.id + '">' + gyou.name + '</a></td>' +
                    '<td>' + gyou.email + '</td>' +
                    '<td><input type="checkbox" name="id" value="' + gyou.id + '"></td>' +
                    '<td><a href="/edit?id=' + gyou.id + '">編集</a>　' +
                    '<a href="/delete?id=' + gyou.id + '">削除</a></td></tr>';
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
