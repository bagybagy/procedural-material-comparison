# Procedural Material Comparison

テクスチャマッピングとリアルタイム・プロシージャルテクスチャリングの比較。

操作デモ: index.html。方式、先行研究、計測条件: details.html。
第三者ライブラリのライセンスは同梱ファイルを参照。

## 使用技術・クレジット

- 形状生成: [Hi3D Flash](https://www.hitem3d.ai/)。
- リグ設計参考: [Conceptual Smooth Rigging / gokayfem](https://github.com/gokayfem/conceptual-smooth-rigging)（[MIT](https://github.com/gokayfem/conceptual-smooth-rigging/blob/main/LICENSE)）。設計指針を参照し、個別リグ・補正を実装。外部のモデルやアドオンは使用していません。
- 形状簡略化: [meshoptimizer 0.24.0 / Arseny Kapoulkine](https://github.com/zeux/meshoptimizer)（[MIT](MESHOPT-LICENSE.md)）。
- リアルタイム表示: [Three.js 0.180.0](https://github.com/mrdoob/three.js)（[MIT](THREE-LICENSE.txt)）。材質の数式・表面解析は独自実装。
- 制作・検証: Blender、Python、NumPy、SciPy、Numba、Pillow、Khronos glTF Validator。
