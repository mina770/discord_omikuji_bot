const { REST, Routes, ApplicationCommandOptionType } = require('discord.js');
// dotenvモジュールを読み込み、.envファイルを環境変数として設定します。
require('dotenv').config();

// .envファイルからDiscordのBotトークンとクライアントIDを読み込みます。
const TOKEN = process.env.DISCORD_BOT_TOKEN;
const CLIENT_ID = process.env.DISCORD_CLIENT_ID;

// トークンまたはクライアントIDが設定されていない場合は、エラーを出力してプログラムを終了します。
if (!TOKEN || !CLIENT_ID) {
    console.error('.envファイルにトークンまたはクライアントIDが設定されていません。');
    process.exit(1);
}

// Botに登録するスラッシュコマンドを定義します。
const commands = [
    // 元のBotのコマンド
    {
        name: 'hello',
        description: '挨拶を返します。'
    },
    {
        name: 'omikuji',
        description: 'おみくじを引きます。'
    },
    {
        name: 'dice',
        description: 'サイコロを振ります。'
    },
    {
        name: 'help',
        description: 'Botのコマンド一覧を表示します。'
    },
    {
        name: 'userinfo',
        description: 'ユーザー情報を表示します。'
    },
    {
        name: 'serverinfo',
        description: 'サーバー情報を表示します。'
    },
    {
        name: 'purge',
        description: '指定した数のメッセージを削除します。',
        options: [
            {
                name: 'count',
                description: '削除するメッセージの件数（1～100）',
                type: ApplicationCommandOptionType.Integer,
                required: true,
            }
        ]
    },
    // コインBotのコマンド
    {
        name: 'balance',
        description: '自分のコイン残高を確認します。'
    },
    {
        name: 'daily',
        description: '1日1回、デイリーボーナスを受け取ります。'
    },
    {
        name: 'give',
        description: '他のユーザーにコインを贈ります。',
        options: [
            {
                name: 'user',
                description: 'コインを贈る相手',
                type: ApplicationCommandOptionType.User,
                required: true
            },
            {
                name: 'amount',
                description: '送るコインの数',
                type: ApplicationCommandOptionType.Integer,
                required: true
            }
        ]
    }
];

// Discord APIにコマンドを登録するためのRESTクライアントを初期化します。
const rest = new REST({ version: '10' }).setToken(TOKEN);

(async () => {
    try {
        console.log(`Started refreshing ${commands.length} application (/) commands.`);

        // Discord APIのアプリケーションコマンドエンドポイントに、新しいコマンドを登録します。
        await rest.put(
            Routes.applicationCommands(CLIENT_ID),
            { body: commands },
        );

        console.log('Successfully reloaded application (/) commands.');
    } catch (error) {
        console.error(error);
    }
})();
