import discord
import os
from dotenv import load_dotenv

# .envファイルを読み込む
# ファイル名を kanri.env に指定して読み込む
load_dotenv(dotenv_path='./kanri.env') # ここを修正

# .envファイルからトークンを取得
TOKEN = os.getenv('DISCORD_BOT_TOKEN') # .envファイル内の変数名は同じでOK

intents = discord.Intents.default()
intents.message_content = True

client = discord.Client(intents=intents)

@client.event
async def on_ready():
    print(f'Logged in as {client.user} (ID: {client.user.id})')
    print('------')

@client.event
async def on_message(message):
    if message.author == client.user:
        return

    if message.content.startswith('hello'):
        await message.channel.send('Hello!')

client.run(TOKEN)