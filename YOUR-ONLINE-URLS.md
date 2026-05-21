# fayewang-dot — 您的正式公网地址（已上线）

**公网根域名：**

```
https://l-real-estate-sales-production.up.railway.app
```

---

## 常用链接

| 用途 | 链接 |
|------|------|
| 首页 | https://l-real-estate-sales-production.up.railway.app/ |
| Agent 登录 | https://l-real-estate-sales-production.up.railway.app/portal/login |
| 提案历史 | https://l-real-estate-sales-production.up.railway.app/portal |
| 新建提案 | https://l-real-estate-sales-production.up.railway.app/create |
| 示例业主页（需先 seed） | https://l-real-estate-sales-production.up.railway.app/p/south-yarra-demo-prestige |

GitHub：https://github.com/fayewang-dot/l-real-estate-sales

---

## Railway 环境变量（请对照 Variables）

| 变量 | 应设为 |
|------|--------|
| `DATA_DIR` | `/data` |
| `NEXT_PUBLIC_APP_URL` | `https://l-real-estate-sales-production.up.railway.app`（无末尾 `/`） |
| `PORTAL_PASSWORD` | 您自设的密码 |

改 `NEXT_PUBLIC_APP_URL` 后务必 **Redeploy**。

Volume 挂载路径：`/data`

---

## 检测结果（最近一次）

| 页面 | 状态 |
|------|------|
| 首页 `/` | 正常 |
| `/portal/login` | 正常 |
| `/create` | 正常 |
| 示例 `/p/south-yarra-demo-prestige` | 404（尚未写入演示数据，见下） |

### 若要示例链接可打开

在 Railway → 服务 → **Shell**（或一次性命令）执行：

```bash
npm run seed:demo
npm run import-sales-seed
```

然后再打开示例链接。
