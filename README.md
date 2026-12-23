# jessedoka.co

## Publishing a post

Posts are written in Obsidian, in the vault's `publish/` folder. That folder is the source of truth, so don't edit `content/` by hand.

```bash
yarn post                # list every post and whether the site matches the vault
yarn post merkle-trees   # convert one note, write it to content/, show the diff
```

Nothing is committed or pushed for you. Read the diff, then commit and push to publish.

- The file path becomes the tag and the web address: `publish/blockchain/merkle-trees.md` is `/blog/merkle-trees`, tagged `blockchain`.
- Needs `title`, `publishedAt` (YYYY-MM-DD) and `summary`. Other properties, `%%comments%%` and a `## related` section stay in the vault.
- `[[links]]` to other posts become web links. All others become plain text.
- Diagrams and charts are ` ```mermaid ` blocks. For a caption, put the block in a callout:

````markdown
> [!figure] One sentence that says what the picture shows.
> ```mermaid
> flowchart LR
>   A --> B
> ```
````

- Site-only components go in a callout too, as inline code: `` > `<MerkleTamper />` ``
- The vault folder defaults to `~/Documents/BEAR/publish`. Set `VAULT_PUBLISH_DIR` to change it.
