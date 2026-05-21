# Railway 看不到项目？从零创建（fayewang-dot）

GitHub 已有代码：**https://github.com/fayewang-dot/l-real-estate-sales**  
若 Railway Dashboard 是空的，说明**还没在 Railway 创建项目**，按下面做即可。

---

## 第 0 步：确认登录的是对的 GitHub

1. 打开 https://railway.com/dashboard  
2. 右上角头像 → 确认是用 **fayewang-dot** 对应的账号登录（与推送代码的 GitHub 一致）。  
3. 若不对：Logout → **Login with GitHub** → 选 **fayewang-dot**。

---

## 第 1 步：新建项目并连接仓库

1. 打开：**https://railway.com/new**  
2. 选 **GitHub Repository**（或 “Deploy from GitHub repo”）。  
3. 第一次会提示 **Configure GitHub App** → 点 **Configure**，在 GitHub 页面：
   - 选账号 **fayewang-dot**
   - Repository access：选 **Only select repositories**
   - 勾选 **`l-real-estate-sales`**
   - Save  
4. 回到 Railway，在列表里选 **`fayewang-dot/l-real-estate-sales`**。  
5. 等待自动创建项目并开始构建（约 3–10 分钟）。

此时 Dashboard 应出现**一个新项目**（名称可能是仓库名 `l-real-estate-sales`，不一定是 `lre-prestige-sales`，都正常）。

---

## 第 2 步：打开「服务」并看部署是否成功

1. 点进新项目。  
2. 画布上应有一个 **服务卡片**（方块）。点它。  
3. 点 **Deployments**：
   - **绿色 Success / Active** → 继续第 3 步  
   - **红色 Failed** → 点进去看日志，把最后 20 行复制发给我  
   - **Building** → 等完成  

---

## 第 3 步：生成公网域名（您要找的链接在这里）

1. 仍在该服务内 → **Settings**  
2. 找到 **Networking** → **Public Networking**  
3. 点 **Generate Domain**  
4. 复制出现的地址，例如：  
   `https://l-real-estate-sales-production.up.railway.app`  

**把这一整行发给我即可。**

---

## 第 4 步：Volume（数据持久化）

1. 项目画布左侧或顶部 → **Volumes**（或 Service → Settings → Volumes）  
2. **Add Volume** → Mount Path 填：`/data`  
3. 挂到 **web 服务**（您刚部署的那个服务）

---

## 第 5 步：环境变量

服务 → **Variables** → 添加：

```
DATA_DIR=/data
NEXT_PUBLIC_APP_URL=https://<第3步复制的域名，不要末尾/>
PORTAL_PASSWORD=<您自设的强密码>
```

保存后点 **Redeploy**（或 Deployments → Redeploy）。

---

## 第 6 步：验证

浏览器打开：

- `https://<您的域名>/` — 首页  
- `https://<您的域名>/portal/login` — Agent 登录  

---

## 常见问题

### A. 列表里没有 `l-real-estate-sales`

- GitHub App 未授权该仓库 → 重做第 1 步第 3 点的 Configure。  
- 仓库是 Private → 必须在 GitHub App 里显式勾选该私有库。

### B. Dashboard 完全空白

- 未登录 / 登错账号 → 第 0 步。  
- 项目在 **另一个 Team** → 左上角切换 Workspace/Team。

### C. 构建失败

- 把 Deployments 日志最后一段发我。  
- 确认仓库 `main` 分支有 `Dockerfile`（已有）。

### D. 仍不想用 Railway

可继续用已上线的 **listing-proposal-two（Vercel）** 做日常；LRealEstateSales 可以后再部署。

---

## 您发给我什么最有用

任选其一：

```
已成功，域名是：https://xxxx.up.railway.app
```

或：

```
第 X 步卡住：[截图或英文报错原文]
```
