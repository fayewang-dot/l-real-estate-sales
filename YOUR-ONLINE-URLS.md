# fayewang-dot — 您的上线信息

## GitHub

| 项目 | 地址 |
|------|------|
| 个人主页 | https://github.com/fayewang-dot |
| **请创建或确认仓库** | https://github.com/fayewang-dot/l-real-estate-sales |
| 创建空仓库（一键打开） | https://github.com/new?name=l-real-estate-sales&owner=fayewang-dot |

> 当前 GitHub 上还没有 `l-real-estate-sales` 仓库（或名称不同）。  
> 请在 GitHub 新建空仓库，名称填 **`l-real-estate-sales`**，不要勾选 README，然后双击 **`一键上线.bat`** 推送。

推送命令（在项目文件夹 PowerShell）：

```powershell
& "C:\Program Files\Git\bin\git.exe" push -u origin main
```

---

## Railway（连接上述仓库后）

1. https://railway.com/new → Deploy from GitHub → 选 `fayewang-dot/l-real-estate-sales`
2. Volume 挂载：`/data`
3. 环境变量：

```
DATA_DIR=/data
NEXT_PUBLIC_APP_URL=https://<Railway 生成的域名>
PORTAL_PASSWORD=<您自设的密码>
```

4. Networking → Generate Domain

---

## 部署完成后的地址（把 `<域名>` 换成 Railway 实际域名）

| 用途 | URL |
|------|-----|
| 首页 | `https://<域名>/` |
| Agent 登录 | `https://<域名>/portal/login` |
| 示例提案 | `https://<域名>/p/south-yarra-demo-prestige` |

本地 Git 远程已配置为：

`https://github.com/fayewang-dot/l-real-estate-sales.git`
