# 石臼湖鸟类辨识

## 本地开发

使用 Node.js `^22.18.0 || >=24.12.0`。

```sh
npm ci
npm run dev
npm run type-check
npm run build
npm run preview
```

开发地址为 `http://localhost:5182`，构建预览地址为 `http://localhost:4182`。应用从站点根目录运行，保留 `/quiz/image`、`/quiz/audio`、`/catalog`、`/species/:id` 和 `/profile`。

## 更新题库

将年度完整导出保存为 `data/checklists/24.csv`、`25.csv` 和 `26.csv`。更新 2026 年数据时，只需替换该目录下的 `26.csv`。开发服务器和生产构建会自动合并三年的名录，并分别读取每年的记录次数。重新部署后，线上页面即使用新数据。

CSV 需要包含「鸟种编号」「中文名」「拉丁学名」「记录次数」四列。已有鸟种沿用本地资料和媒体，尚无资料的鸟种也会列入名录。

如需更新照片、录音或物种资料，可通过 UNiaoer 检出目录刷新本地资料快照：

```sh
npm run refresh:data -- /path/to/UNiaoer
```

照片和录音沿用 `bird.wewalk.world` 的网址，作者、来源与许可随素材保留并在页面展示。代码采用 MIT 许可证，媒体和数据沿用各自的许可。

## 发布到 Cloudflare Pages

1. 在 Shijiu 项目中运行 `npm ci` 和 `npm run build`。
2. 在 Cloudflare 控制台的 **Workers & Pages** 中创建独立的 Pages Direct Upload 项目（例如 `shijiu`），上传 `dist` 目录并部署。保持产物没有顶层 `404.html`，使 Pages 对 `/catalog`、`/profile` 等直达路径回退到根目录的 `index.html`。[Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Pages 路由](https://developers.cloudflare.com/pages/configuration/serving-pages/)
3. 在该 Pages 项目的 **Custom domains** 中添加 `shijiuhu.rukobean.com`。如果 DNS 由 Cloudflare 管理，在控制台确认 DNS 记录。如果 DNS 由其他提供商管理，先在 Pages 中关联域名，再将该子域名的 CNAME 指向项目的 `*.pages.dev` 地址。[Pages 自定义域名](https://developers.cloudflare.com/pages/configuration/custom-domains/)
4. 域名启用后，确认 `https://shijiuhu.rukobean.com` 可通过 HTTPS 访问，直接打开和刷新名录、物种详情及错题本页面，并检查看图和听音题中的照片与录音能正常加载。

错题本按浏览器来源保存。原开发地址上的错题会继续保留在该地址，新域名上的错题本从空白开始。
