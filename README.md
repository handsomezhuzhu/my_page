# Simon 个人主页 · Simon 個人主頁

[简体中文](#简体中文) | [繁體中文](#繁體中文)

---

## 简体中文

`codex/ascii-portfolio` 基于 Next.js 构建，使用 Canvas 2D 绘制 ASCII 动效。页面布局和滚动效果参考 [The Content Architecture](https://www.contentarchitecture.dev/)。

本仓库通过分支维护两个语言版本，除字体、文案与页脚备案信息外完全一致：

| 分支 | 语言 | 字体 | 页脚备案 | 部署方式 |
| --- | --- | --- | --- | --- |
| `main` | 简体（zh-CN） | Noto Serif SC | 显示 ICP / 公安备案 | 手动构建后上传 `out` 目录到服务器 |
| `traditional` | 繁体（zh-HK） | Noto Serif TC | 不显示备案 | 推送后由 Cloudflare Pages 自动构建部署 |

### 功能特点

- 首屏字符环支持长按和释放，向下滚动会从圆心展开座右铭和链接目录
- 七个站点入口各有对应的字符图形，点击字符区域可触发波纹
- 系统开启减少动态效果后，页面使用静态画面和普通滚动布局
- 响应式布局
- 备案信息可通过配置显示/隐藏

### 本地开发

```bash
npm install
npm run dev
```

打开 http://localhost:3000 查看效果。

### 构建静态页面

```bash
npm run build
```

构建完成后，静态文件会生成在 `out` 目录中。可使用 `npx serve out` 本地预览。

### 部署

#### 简体版（main）→ 自有服务器

```bash
npm run build
scp -r out/* 用户名@服务器IP:/var/www/html/
# 或使用 rsync（推荐，只上传变化部分）
rsync -avz --delete out/ 用户名@服务器IP:/var/www/html/
```

Nginx 配置示例：

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

#### 繁体版（traditional）→ Cloudflare Pages

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. 进入 **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
3. 选择本仓库，构建设置：
   - **Production branch**: `traditional`
   - **Framework preset**: `Next.js (Static HTML Export)`（或 None + 手动配置）
   - **Build command**: `npm run build`
   - **Build output directory**: `out`
4. 点击 **Save and Deploy**，之后每次推送 `traditional` 分支即自动更新

### 切换语言版本

```bash
git checkout main         # 简体版
git checkout traditional  # 繁体版
```

修改公共代码时建议：先在 `main` 上提交，再 `git checkout traditional && git merge main` 同步，繁体分支只保留语言相关的差异提交。

### 配置说明

- 备案信息：编辑 `lib/config.ts`，`showBeian` 控制是否显示备案
- 导航链接、入口顺序和图形名称在 `lib/home-links.ts` 中配置
- 座右铭与文案在 `components/hero-section.tsx` 中编辑

### 目录结构

```
├── app/
│   ├── globals.css          # 全局样式和动画
│   ├── layout.tsx           # 页面布局（字体 / lang / metadata）
│   └── page.tsx             # 首页
├── components/
│   ├── home-shell.tsx       # 页面结构
│   ├── orbit.tsx            # 字符环和滚动转场
│   ├── code-field.tsx       # 字符图案和分区过渡
│   ├── site-header.tsx      # 顶部栏
│   ├── hero-section.tsx     # 首屏、座右铭和链接目录
│   ├── feature-sections.tsx # 站点入口
│   ├── footer.tsx           # 页脚（备案）
│   └── rolling-text.tsx     # 悬停文字
├── lib/
│   ├── ascii.ts             # 字形缓存和动画循环
│   ├── symbols.ts           # 图形绘制
│   ├── home-links.ts        # 链接数据
│   └── config.ts            # 站点配置
└── public/                  # 静态资源
```

---

## 繁體中文

`codex/ascii-portfolio` 基於 Next.js 構建，使用 Canvas 2D 繪製 ASCII 動效。頁面佈局和捲動效果參考 [The Content Architecture](https://www.contentarchitecture.dev/)。

本倉庫透過分支維護兩個語言版本，除字體、文案與頁尾備案資訊外完全一致：

| 分支 | 語言 | 字體 | 頁尾備案 | 部署方式 |
| --- | --- | --- | --- | --- |
| `main` | 簡體（zh-CN） | Noto Serif SC | 顯示 ICP / 公安備案 | 手動構建後上傳 `out` 目錄到伺服器 |
| `traditional` | 繁體（zh-HK） | Noto Serif TC | 不顯示備案 | 推送後由 Cloudflare Pages 自動構建部署 |

### 功能特點

- 首屏字元環支援長按和釋放，向下捲動會從圓心展開座右銘和連結目錄
- 七個網站入口各有對應的字元圖形，點擊字元區域可觸發波紋
- 系統開啟減少動態效果後，頁面使用靜態畫面和普通捲動佈局
- 游標擾動字元、按鈕懸停時逐字翻動
- 響應式佈局
- 備案資訊可透過設定顯示/隱藏

### 本地開發

```bash
npm install
npm run dev
```

開啟 http://localhost:3000 檢視效果。

### 構建靜態頁面

```bash
npm run build
```

構建完成後，靜態檔案會產生在 `out` 目錄中。可使用 `npx serve out` 本地預覽。

### 部署

#### 簡體版（main）→ 自有伺服器

```bash
npm run build
scp -r out/* 使用者名稱@伺服器IP:/var/www/html/
# 或使用 rsync（推薦，只上傳變化部分）
rsync -avz --delete out/ 使用者名稱@伺服器IP:/var/www/html/
```

Nginx 設定範例：

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

#### 繁體版（traditional）→ Cloudflare Pages

1. 登入 [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. 進入 **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
3. 選擇本倉庫，構建設定：
   - **Production branch**: `traditional`
   - **Framework preset**: `Next.js (Static HTML Export)`（或 None + 手動設定）
   - **Build command**: `npm run build`
   - **Build output directory**: `out`
4. 點擊 **Save and Deploy**，之後每次推送 `traditional` 分支即自動更新

### 切換語言版本

```bash
git checkout main         # 簡體版
git checkout traditional  # 繁體版
```

修改公共程式碼時建議：先在 `main` 上提交，再 `git checkout traditional && git merge main` 同步，繁體分支只保留語言相關的差異提交。

### 設定說明

- 備案資訊：編輯 `lib/config.ts`，`showBeian` 控制是否顯示備案
- 導覽連結、入口順序和圖形名稱在 `lib/home-links.ts` 中設定
- 座右銘與文案在 `components/hero-section.tsx` 中編輯

### 目錄結構

```
├── app/
│   ├── globals.css          # 全域樣式和動畫
│   ├── layout.tsx           # 頁面佈局（字體 / lang / metadata）
│   └── page.tsx             # 首頁
├── components/
│   ├── home-shell.tsx       # 頁面結構
│   ├── orbit.tsx            # 字元環和捲動轉場
│   ├── code-field.tsx       # 字元圖案和分區過渡
│   ├── site-header.tsx      # 頂部欄
│   ├── hero-section.tsx     # 首屏、座右銘和連結目錄
│   ├── feature-sections.tsx # 網站入口
│   ├── footer.tsx           # 頁尾（備案）
│   └── rolling-text.tsx     # 懸停文字
├── lib/
│   ├── ascii.ts             # 字形快取和動畫迴圈
│   ├── symbols.ts           # 圖形繪製
│   ├── home-links.ts        # 連結資料
│   └── config.ts            # 站點設定
└── public/                  # 靜態資源
```

---

© 2025 Simon. All rights reserved.
