const { Client, Events, GatewayIntentBits, Partials, PermissionsBitField, EmbedBuilder, SlashCommandBuilder, ApplicationCommandOptionType } = require('discord.js');
const fs = require('fs');
const path = require('path');
// .envファイルを読み込むために必要
require('dotenv').config();

// .envファイルからトークンとクライアントIDを読み込む
const TOKEN = process.env.DISCORD_BOT_TOKEN;
const CLIENT_ID = process.env.DISCORD_CLIENT_ID;

if (!TOKEN || !CLIENT_ID) {
    console.error('.envファイルにトークンまたはクライアントIDが設定されていません。起動を停止します。');
    process.exit(1);
}

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.MessageContent,
    ],
    partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

// コインBot機能のためのデータ
const userCoins = new Map();
const dailyClaimed = new Map();

// セキュリティ機能のためのデータ
const spamLimit = 5;
const spamInterval = 7000;
const userMsgTimes = new Map();
const pingCount = new Map();

client.once('ready', () => {
    console.log(`✅ 全機能統合 Bot 起動完了 - ${client.user.tag}`);
});

// 新しいメンバーが参加したときのイベントリスナー
client.on('guildMemberAdd', member => {
    const channel = member.guild.channels.cache.find(ch => ch.name === 'general');
    if (!channel) return;

    const welcomeEmbed = new EmbedBuilder()
        .setColor(0x0099FF)
        .setTitle('新しいメンバーが参加しました！')
        .setDescription(`${member}さん、${member.guild.name}へようこそ！\nこのBotの使い方は /help で確認できます。`)
        .setThumbnail(member.user.displayAvatarURL())
        .setTimestamp();

    channel.send({ embeds: [welcomeEmbed] });
});

// スラッシュコマンドに応答するイベントリスナー
client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const { commandName } = interaction;
    const userId = interaction.user.id;

    switch (commandName) {
        // 元のBot機能
        case 'hello':
            await interaction.reply('Hello!');
            break;
        case 'omikuji':
            const omikujiResults = ['大吉', '吉', '中吉', '小吉', '末吉', '凶'];
            const result = omikujiResults[Math.floor(Math.random() * omikujiResults.length)];
            await interaction.reply(`あなたが出したおみくじの結果は「**${result}**」です！`);
            break;
        case 'dice':
            const diceRoll = Math.floor(Math.random() * 6) + 1;
            await interaction.reply(`🎲サイコロの結果は「**${diceRoll}**」です！`);
            break;
        case 'help':
            const helpEmbed = new EmbedBuilder()
                .setColor(0x0099FF)
                .setTitle('Botのコマンド一覧')
                .setDescription('Botが使えるコマンドと使い方です。')
                .addFields(
                    { name: '/hello', value: '挨拶を返します。', inline: true },
                    { name: '/omikuji', value: '今日のおみくじを引きます。', inline: true },
                    { name: '/dice', value: 'サイコロを振って、1から6の数字を出します。', inline: true },
                    { name: '/userinfo', value: '実行したユーザーの情報を表示します。', inline: true },
                    { name: '/serverinfo', value: 'このサーバーの情報を表示します。', inline: true },
                    { name: '/purge <count>', value: '指定した件数のメッセージを削除します。\n(例: `/purge 10`で10件削除)', inline: false },
                    { name: '/balance', value: '自分のコイン残高を確認します。', inline: true },
                    { name: '/daily', value: '1日1回、デイリーボーナスを受け取ります。', inline: true },
                    { name: '/give <user> <amount>', value: '他のユーザーにコインを贈ります。', inline: true }
                )
                .setTimestamp();
            await interaction.reply({ embeds: [helpEmbed], ephemeral: true });
            break;
        case 'userinfo':
            const user = interaction.user;
            const member = interaction.member;
            const userEmbed = new EmbedBuilder()
                .setColor(member.displayHexColor)
                .setTitle('ユーザー情報')
                .addFields(
                    { name: 'ユーザー名', value: user.username, inline: true },
                    { name: 'サーバーでのニックネーム', value: member.nickname || 'なし', inline: true },
                    { name: 'ユーザーID', value: user.id, inline: false },
                    { name: 'アカウント作成日', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:f>`, inline: true },
                    { name: 'サーバー参加日', value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:f>`, inline: true },
                )
                .setThumbnail(user.displayAvatarURL({ dynamic: true }))
                .setTimestamp();
            await interaction.reply({ embeds: [userEmbed], ephemeral: true });
            break;
        case 'serverinfo':
            const guild = interaction.guild;
            const serverEmbed = new EmbedBuilder()
                .setColor(0x0099FF)
                .setTitle('サーバー情報')
                .addFields(
                    { name: 'サーバー名', value: guild.name, inline: true },
                    { name: 'サーバーID', value: guild.id, inline: true },
                    { name: 'オーナー', value: `<@${guild.ownerId}>`, inline: true },
                    { name: 'メンバー数', value: `${guild.memberCount}人`, inline: true },
                    { name: 'サーバー作成日', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:f>`, inline: true },
                )
                .setThumbnail(guild.iconURL({ dynamic: true }))
                .setTimestamp();
            await interaction.reply({ embeds: [serverEmbed], ephemeral: true });
            break;
        case 'purge':
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
                return await interaction.reply({ content: 'このコマンドを実行する権限がありません。', ephemeral: true });
            }
            const count = interaction.options.getInteger('count');
            if (count < 1 || count > 100) {
                return await interaction.reply({ content: '削除できるメッセージの件数は1から100の間です。', ephemeral: true });
            }
            await interaction.channel.bulkDelete(count, true)
                .then(messages => {
                    interaction.reply({ content: `${messages.size}件のメッセージを削除しました。`, ephemeral: true });
                })
                .catch(error => {
                    console.error(error);
                    interaction.reply({ content: 'メッセージの削除中にエラーが発生しました。', ephemeral: true });
                });
            break;

        // コインBot機能
        case 'balance':
            const balance = userCoins.get(userId) || 0;
            const balanceEmbed = new EmbedBuilder()
                .setColor(0xFFA500)
                .setTitle('💰 コイン残高')
                .setDescription(`${interaction.user.username}さんの現在の残高は **${balance} コイン** です。`);
            await interaction.reply({ embeds: [balanceEmbed] });
            break;

        case 'daily':
            const now = new Date();
            const lastClaimed = dailyClaimed.get(userId);
            const oneDay = 24 * 60 * 60 * 1000;

            if (lastClaimed && now.getTime() - lastClaimed.getTime() < oneDay) {
                const timeLeft = oneDay - (now.getTime() - lastClaimed.getTime());
                const hours = Math.floor(timeLeft / (1000 * 60 * 60));
                const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
                await interaction.reply({ content: `デイリーボーナスはまだ受け取れません。残り ${hours} 時間 ${minutes} 分です。`, ephemeral: true });
            } else {
                const dailyReward = 100;
                const currentBalance = userCoins.get(userId) || 0;
                userCoins.set(userId, currentBalance + dailyReward);
                dailyClaimed.set(userId, now);

                const dailyEmbed = new EmbedBuilder()
                    .setColor(0x32CD32)
                    .setTitle('🎁 デイリーボーナス！')
                    .setDescription(`**${dailyReward} コイン** を手に入れました！\n現在の残高は **${userCoins.get(userId)} コイン** です。`);
                await interaction.reply({ embeds: [dailyEmbed] });
            }
            break;

        case 'give':
            const recipientUser = interaction.options.getUser('user');
            const amount = interaction.options.getInteger('amount');
            const senderBalance = userCoins.get(userId) || 0;

            if (amount <= 0) {
                return await interaction.reply({ content: '送るコインの数は1以上である必要があります。', ephemeral: true });
            }

            if (senderBalance < amount) {
                return await interaction.reply({ content: 'コインが不足しています。', ephemeral: true });
            }

            if (recipientUser.id === userId) {
                return await interaction.reply({ content: '自分自身にコインを送ることはできません。', ephemeral: true });
            }

            userCoins.set(userId, senderBalance - amount);
            const recipientBalance = userCoins.get(recipientUser.id) || 0;
            userCoins.set(recipientUser.id, recipientBalance + amount);

            const giveEmbed = new EmbedBuilder()
                .setColor(0x1E90FF)
                .setDescription(`${interaction.user.username}さんが ${recipientUser.username}さんに **${amount} コイン**を送りました。\n${recipientUser.username}さんの残高は **${userCoins.get(recipientUser.id)} コイン** になりました。`);
            await interaction.reply({ embeds: [giveEmbed] });
            break;
    }
});

// メッセージ監視（スパム・メンション連打）
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    if (!message.guild) return;

    const now = Date.now();

    // スパム監視
    const times = userMsgTimes.get(message.author.id) || [];
    const recent = times.filter(t => now - t < spamInterval);
    recent.push(now);
    userMsgTimes.set(message.author.id, recent);

    if (recent.length > spamLimit) {
        try {
            await message.delete();
            await message.channel.send(`<@${message.author.id}> スパム行為はやめてください。`);
        } catch (e) {
            console.error('スパムメッセージ削除エラー:', e);
        }
        return;
    }

    // 大量メンション監視
    if (message.mentions.everyone || message.mentions.roles.size > 0 || message.mentions.users.size > 5) {
        const id = message.author.id;
        if (!pingCount.has(id)) pingCount.set(id, []);
        pingCount.set(id, [...pingCount.get(id).filter(t => now - t < 10000), now]);

        // 10秒間に3回以上のメンション連打でメッセージを削除
        if (pingCount.get(id).length >= 3) {
            try {
                await message.delete();
                await message.channel.send(`<@${id}> 大量メンションは制限されています。`);
            } catch (e) {
                console.error('メンションメッセージ削除エラー:', e);
            }
        }
    }
});

client.login(TOKEN);
