# DataKit FigureFit

[Try FigureFit in your browser](https://leonardo-leo-li.github.io/datakit-figurefit/) · [Free offline ZIP](https://github.com/Leonardo-leo-li/datakit-figurefit/releases/download/v1.0.0/FigureFit-Offline-v1.0.0.zip) · [Release notes and checksum](https://github.com/Leonardo-leo-li/datakit-figurefit/releases/tag/v1.0.0)

Check whether a single raster figure has enough pixels for its intended print width before submitting a manuscript. FigureFit runs offline in your browser and keeps images on your device.

## Quick start

1. [Download the v1.0.0 ZIP](https://github.com/Leonardo-leo-li/datakit-figurefit/releases/download/v1.0.0/FigureFit-Offline-v1.0.0.zip) and extract it. Keep `index.html`, `app.js` and `figurefit.js` together.
2. Double-click `index.html` to open it in a modern browser such as Chrome or Edge. No installation is needed.
3. Choose a PNG, JPEG or WebP file, or enter its final pixel width and height after cropping.
4. Set the print width in millimetres and the target pixels per inch (PPI) from your journal’s instructions.

Try changing the default width from **85 mm to 180 mm** while keeping the same 1200 × 800 px image and 300 PPI target.

| Print width | Effective PPI | Minimum width | Result |
| --- | --- | --- | --- |
| 85 mm | 358.59 | 1004 px | Pass |
| 180 mm | 169.33 | 2126 px | 926 px short |

At 300 PPI, this image can print up to 101.6 mm wide. For a wider layout, export more pixels from the original source. Changing the DPI metadata alone adds no detail.

Effective PPI equals pixel width × 25.4 ÷ print width in mm. The check uses the full precision of the inputs, so a one-pixel shortfall matters even if the displayed PPI rounds up.

FigureFit checks dimensions only. It cannot assess visual quality or guarantee acceptance. PDF, SVG and TIFF files cannot be opened directly. For raster output, enter the final pixel dimensions manually.

## 中文使用说明

[直接在线试用](https://leonardo-leo-li.github.io/datakit-figurefit/)，无需注册。也可下载并解压 ZIP，将 `index.html`、`app.js` 和 `figurefit.js` 保留在同一目录。双击 `index.html` 即可离线使用。选择一张 PNG、JPEG 或 WebP 图片，也可手动填写裁切后的像素宽高。图片只在本机读取。

按期刊要求填写排版宽度（毫米）和目标 PPI。若像素不足，可缩小排版宽度，或从原始文件重新导出更高分辨率的图片。仅修改 DPI 标签不会增加画面细节。

## Checking more than one figure?

The web and offline single-image tools are free. For a whole manuscript, the separate [FigureFit Excel workbook](https://lifescience-datakit.pocketsflow.com/6b2b618d068c83702cab1a8f?utm_source=github&utm_medium=referral&utm_campaign=figurefit_readme) (US$6 once) has 50 rows per calculator for batch checks, square panel layouts and scaled label and line sizes.

单图检查器可免费使用。需要核对整篇论文时，可另选 Excel 工作簿（一次付费 6 美元），批量检查最多 50 张图，并规划组图、估算缩放后的字号和线宽。

## JavaScript API

Use CommonJS in Node.js or load `figurefit.js` as a browser script to access `FigureFit`.

```js
const FigureFit = require('./figurefit.js')
const result = FigureFit.check(1200, 800, 180, 300)
console.log(result.pass, result.missingPx) // false 926
```

`check(widthPx, heightPx, printMm, targetPpi)` accepts numbers or plain decimal strings. Both pixel dimensions must be integers from 1 to 1,000,000. Print width ranges from 0.001 to 10,000 mm with up to three decimal places. Target PPI must be an integer from 1 to 10,000.

The result includes `ppi`, `minWidthPx`, `maxWidthMm`, `printHeightMm`, `missingPx` and `pass`. Invalid inputs throw a `RangeError` with the parameter name in `error.field`.

## Contributing

Run `node --test figurefit.test.cjs` from the project directory with Node.js 18 or newer. Please add a test for any change to the calculation.

[Issues](https://github.com/Leonardo-leo-li/datakit-figurefit/issues) are public. Share the four input values, expected result and browser version. Use synthetic examples and keep unpublished figures and personal data private.

## License

[MIT](LICENSE)
