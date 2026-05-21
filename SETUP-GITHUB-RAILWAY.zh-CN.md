# 从零上线：GitHub + Railway（约 15 分钟）

> **说明**：GitHub / Railway 账号必须用**您本人邮箱**注册，AI 无法代您开户。下面已把仓库、域名命名和一键脚本都准备好，您只需按步骤点几下。

## 已为您预定的命名

| 项目 | 建议名称 |
|------|----------|
| GitHub 仓库 | `l-real-estate-sales` |
| Railway 项目 | `lre-prestige-sales` |
| 公网地址（部署后） | `https://lre-prestige-sales-production.up.railway.app`（Railway 可能略有不同，以控制台为准） |
| Agent 登录 | `https://<您的域名>/portal/login` |
| 示例业主链接 | `https://<您的域名>/p/south-yarra-demo-prestige` |

---

## 第 1 步：注册 GitHub（免费）

1. 打开：https://github.com/signup  
2. 用常用邮箱注册，记住 **用户名**（您的账号：**fayewang-dot**）。  
3. 验证邮箱后即可使用。

---

## 第 2 步：注册 Railway（免费额度）

1. 打开：https://railway.com/new  
2. 选择 **Login with GitHub**（与上一步同一 GitHub 账号）。  
3. 新用户通常有试用额度，够跑本网站。

---

## 第 3 步：在 GitHub 创建空仓库

1. 打开：https://github.com/new  
2. 填写：
   - **Repository name**：`l-real-estate-sales`
   - **Visibility**：Private（推荐）或 Public
   - **不要**勾选 “Add a README”（本地已有代码）
3. 点 **Create repository**，记下页面上的仓库地址，形如：  
   `https://github.com/fayewang-dot/l-real-estate-sales.git`

---

## 第 4 步：一键推送代码（本机）

1. 双击运行项目里的：**`一键上线.bat`**  
2. 按提示输入您的 **GitHub 用户名** 和 **仓库地址**（若与上表一致可直接回车）。  
3. 若提示登录 GitHub：浏览器会打开，完成授权后回到终端继续。  
4. 看到 `Push 完成` 即表示代码已在 GitHub。

（也可手动：在项目文件夹打开 PowerShell，执行 `powershell -File scripts\push-to-github.ps1`）

---

## 第 5 步：Railway 一键部署

1. 打开：https://railway.com/new  
2. 选 **Deploy from GitHub repo** → 选 **`l-real-estate-sales`**。  
3. 进入项目 → 选中服务 → **Settings**：
   - **Root Directory**：留空（仓库根目录即可）
   - **Builder**：Dockerfile（已配置 `Dockerfile` + `railway.json`）
4. **Volumes** → **Add Volume**：
   - Mount Path：`/data`
5. **Variables** → 添加：

| 变量名 | 值 |
|--------|-----|
| `DATA_DIR` | `/data` |
| `NEXT_PUBLIC_APP_URL` | 部署完成后 **Settings → Networking → Public URL**（不要末尾 `/`） |
| `PORTAL_PASSWORD` | 您自己的强密码（Agent 登录用） |
| `ANTHROPIC_API_KEY` | 可选，用于 AI 文案 |

6. **Networking** → **Generate Domain**，得到公网地址，例如：  
   `https://lre-prestige-sales-production.up.railway.app`
7. 把该地址**再填回** `NEXT_PUBLIC_APP_URL`，保存后 **Redeploy** 一次。

---

## 第 6 步：验证

| 检查项 | 地址 |
|--------|------|
| 首页 | `https://<域名>/` |
| Agent 登录 | `https://<域名>/portal/login` |
| 示例提案 | `https://<域名>/p/south-yarra-demo-prestige` |

首次部署后可在 Railway **Shell** 或本地执行种子（可选）：

```bash
npm run seed:demo
npm run import-sales-seed
```

（数据会写入 Volume 的 `/data`。）

---

## 常见问题

**Q：链接第二天打不开？**  
A：本地 `npm run dev` 关机即失效；必须用 Railway 公网域名，并配置 Volume + `DATA_DIR=/data`。

**Q：忘记 Portal 密码？**  
A：在 Railway Variables 修改 `PORTAL_PASSWORD` 后 Redeploy。

**Q：想用自有域名（如 `proposals.lrealestate.com.au`）？**  
A：Railway → Networking → Custom Domain → 按提示在域名 DNS 添加 CNAME。

---

## 需要帮助时发给同事的信息

- GitHub 仓库：`https://github.com/<用户名>/l-real-estate-sales`
- Railway 项目名：`lre-prestige-sales`
- 公网 URL：（Railway Networking 里复制）
