# Gmail 连接指南（Sales OS）

## 第一步：Google Cloud（只需做一次）

1. 打开 [Google Cloud Console](https://console.cloud.google.com/)，登录你的 Google 账号。
2. 新建或选择一个项目。
3. 启用 **Gmail API**  
   https://console.cloud.google.com/apis/library/gmail.googleapis.com → 点 **Enable**
4. **OAuth 同意屏幕**  
   https://console.cloud.google.com/apis/credentials/consent  
   - User type：**External**  
   - 填应用名称（例如 `Sales OS`）  
   - 在 **Test users** 里添加 **你要用来发信的 Gmail 地址**
5. **创建凭据**  
   https://console.cloud.google.com/apis/credentials → **Create Credentials** → **OAuth client ID**  
   - Application type：**Web application**  
   - **Authorized redirect URIs** 添加（必须完全一致）：

```
http://localhost:3000/api/auth/google/callback
https://listings.lrealestate.com.au/api/auth/google/callback
```

6. 创建后会显示 **Client ID** 和 **Client secret**，复制保存。

## 第二步：写入项目

在项目文件夹 `C:\AI\Task Flow` 运行：

```powershell
.\scripts\configure-gmail.ps1
```

按提示粘贴 Client ID 和 Client Secret。

或手动创建 `.env.local`：

```env
GOOGLE_CLIENT_ID=你的ClientID.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=你的ClientSecret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback
GMAIL_SESSION_SECRET=随便一长串随机字符
```

## 第三步：重启并连接

```powershell
cd "C:\AI\Task Flow"
npm run dev:clean
```

浏览器打开：http://localhost:3000/settings/gmail → 点 **Connect Gmail** → 用你的 Gmail 授权。

## 第四步：发信

在 listing 页面勾选审阅 → **Send via Gmail**。

## Production（Railway）额外步骤

Railway **Hobby 计划封锁 SMTP**（587/465），production 必须使用 **Google OAuth + Gmail HTTPS API**。

1. 在 Google Cloud OAuth 重定向 URI 中加入（见第一步）。
2. 在 **Railway → Variables** 添加：
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `GMAIL_SESSION_SECRET`（随机长字符串）
   - `GOOGLE_REDIRECT_URI` = `https://listings.lrealestate.com.au/api/auth/google/callback`
3. 部署后打开 https://listings.lrealestate.com.au/settings/gmail
4. 点 **Google 登录连接** → 用 `faye.wang@Lrealestate.com.au` 授权
5. Refresh token 会保存到 Volume（`/app/data/gmail-oauth.json`），redeploy 后仍可用

`GMAIL_USER` / `GMAIL_APP_PASSWORD` 可保留（本地 dev 用），production 发信走 OAuth。

---

### 常见问题

| 问题 | 处理 |
|------|------|
| Server not configured | `.env.local` 未填或 dev 未重启 |
| access_denied | 在 OAuth 同意屏幕把该 Gmail 加为 Test user |
| redirect_uri_mismatch | 重定向 URI 必须与上面完全一致 |
| invalid_state | 再点一次 Connect Gmail |
