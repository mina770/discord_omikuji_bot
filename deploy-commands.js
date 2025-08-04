const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

const commands = [
    {
        name: 'hello',
        description: 'Botが挨拶を返します。',
    },
    {
        name: 'omikuji',
        description: '今日のおみくじを引きます。',
    },
    {
        name: 'dice',
        description: 'サイコロを振ります。',
    },
    {
        name: 'help',
        description: 'コマンドの使い方を表示します。',
    },
    {
        name: 'userinfo',
        description: 'ユーザーの情報を表示します。',
    },
    {
        name: 'serverinfo',
        description: 'サーバーの情報を表示します。',
    },
    {
        name: 'purge',
        description: '指定した件数のメッセージを一括削除します。（管理者専用）',
        options: [
            {
                name: 'count',
                description: '削除するメッセージの件数（1～100）。',
                type: 4, // Integer
                required: true,
            },
        ],
    },
    {
        name: 'smile',
        description: 'スマイル画像を投稿します。',
    },
    {
        name: 'weather',
        description: '指定した都市の天気予報を表示します。',
        options: [
            {
                name: 'city',
                description: '都市名（例：tokyo, osaka）。',
                type: 3, // String
                required: true,
            },
        ],
    },
];

let config;
try {
    config = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'config.json'), 'utf8'));
} catch (error) {
    console.error('config.json ファイルが見つからないか、形式が不正です。');
    process.exit(1);
}

const token = config.token;
const clientId = config.clientId;

if (!token || !clientId) {
    console.error('config.jsonにトークンまたはクライアントIDが設定されていません。');
    process.exit(1);
}

const rest = new REST({ version: '10' }).setToken(token);

(async () => {
    try {
        console.log(`アプリケーションコマンドを ${commands.length} 件登録します。`);

        const data = await rest.put(
            Routes.applicationCommands(clientId),
            { body: commands },
        );

        console.log(`${data.length} 件のアプリケーションコマンドを正常に再登録しました。`);
    } catch (error) {
        console.error(error);
    }
})();