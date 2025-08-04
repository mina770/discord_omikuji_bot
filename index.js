const { Client, GatewayIntentBits, Partials, PermissionsBitField, Events, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

// config.jsonからトークンとクライアントIDを読み込む
let config;
try {
  config = JSON.parse(fs.readFileSync('./config.json', 'utf8'));
} catch (error) {
  console.error('config.json ファイルが見つからないか、形式が不正です。');
  process.exit(1);
}

const TOKEN = config.token;
const CLIENT_ID = config.clientId;

if (!TOKEN || !CLIENT_ID) {
  console.error('config.jsonにトークンまたはクライアントIDが設定されていません。起動を停止します。');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

// スパム対策用の設定
const spamLimit = 5; // 7秒間に5回以上のメッセージでスパムと判断
const spamInterval = 7000;
const userMsgTimes = new Map();

// メンション連打対策
const pingCount = new Map();

client.once('ready', () => {
  console.log(`スマイルBot 起動完了 - ${client.user.tag}`);
});

// 新しいメンバーが参加したときのイベントリスナー
client.on('guildMemberAdd', member => {
  const channel = member.guild.channels.cache.find(ch => ch.name === 'general'); // #general チャンネルを探す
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

  if (commandName === 'hello') {
    await interaction.reply('Hello!');
  } else if (commandName === 'omikuji') {
    const omikujiResults = ['大吉', '吉', '中吉', '小吉', '末吉', '凶'];
    const result = omikujiResults[Math.floor(Math.random() * omikujiResults.length)];
    await interaction.reply(`あなたが出したおみくじの結果は「**${result}**」です！`);
  } else if (commandName === 'dice') {
    const diceRoll = Math.floor(Math.random() * 6) + 1;
    await interaction.reply(`🎲サイコロの結果は「**${diceRoll}**」です！`);
  } else if (commandName === 'help') {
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
        { name: '/smile', value: 'スマイル画像を投稿します。', inline: false },
        { name: '/weather <city>', value: '指定した都市の天気予報を表示します。', inline: false },
        { name: '/createchannel', value: 'あなた専用のテストチャンネルを作成します。', inline: false },
      )
      .setTimestamp();
    await interaction.reply({ embeds: [helpEmbed], ephemeral: true });
  } else if (commandName === 'userinfo') {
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
  } else if (commandName === 'serverinfo') {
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
  } else if (commandName === 'purge') {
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
  } else if (commandName === 'smile') {
    await interaction.reply({ files: ['./sumairu.jpg'] });
  } else if (commandName === 'weather') {
    const city = interaction.options.getString('city');
    const response = await fetch(`https://wttr.in/${city}?format=3`);
    const weatherText = await response.text();
    await interaction.reply(`**${city}** の天気：\n\`\`\`${weatherText}\`\`\``);
  } else if (commandName === 'createchannel') {
    // あなたのユーザーIDを定数として定義
    const allowedUserId = '1226125389785731113';

    // コマンド実行者が許可されたユーザーIDと異なる場合
    if (interaction.user.id !== allowedUserId) {
      return await interaction.reply({
        content: 'このコマンドはあなた専用です。',
        ephemeral: true
      });
    }

    // ユーザーがチャンネル管理権限を持っているかどうかのチェック
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageChannels)) {
      return await interaction.reply({ content: 'チャンネルを作成する権限がありません。', ephemeral: true });
    }
    
    // 「テストチャンネル」という名前でテキストチャンネルを作成
    const newChannel = await interaction.guild.channels.create({
      name: 'テストチャンネル',
      type: 0 // テキストチャンネル
    });
    
    await interaction.reply({ content: `チャンネル「${newChannel.name}」を作成しました！`, ephemeral: true });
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