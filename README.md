# Naturetours

## キルギスのツアーページ

日程、写真、地図、旅行条件は `index.html` で更新します。出発日、日数、料金を変更した場合は `_tools/build-tours.mjs` の該当ツアーの設定と紹介文も更新してください。内容を変更したページの更新日を `sitemap.xml` に反映します。

公開前にサイトのルートで次のコマンドを実行し、生成された2つのHTMLファイルも一緒に公開してください。

```sh
node _tools/build-tours.mjs
node _tools/build-tours.mjs --check
node _tools/check-seo.mjs
```
