# 作業計画書 (02_Planning.md)

本ドキュメントは、[要件定義書 (01_Requirements.md)](file:///c:/Users/user/Documents/dvlp_semi/logic_think/management/01_Requirements.md) に基づき、Motion Timeline Composer のMVP開発に向けた具体的な手順とスケジュールを設定します。
[DIRECTORY_STRUCTURE.md](file:///c:/Users/user/Documents/dvlp_semi/logic_think/.agent/rules/DIRECTORY_STRUCTURE.md) のディレクトリ配置ルールを厳格に遵守します。

---

## 1. 開発フェーズとマイルストーン

MVP開発を以下の4つのフェーズに分けて進行します。

### フェーズ 1: 環境構築とプロジェクト初期化
- **目標**: Tauriプロジェクトのセットアップと、フロントエンドに必要なライブラリ（Three.js, @pixiv/three-vrm）の導入。
- **タスク**:
  - `product/` ディレクトリ内に Tauri アプリを初期化する。
  - フロントエンドに必要なパッケージ（Vite, TypeScript, Three, @pixiv/three-vrm）のインストール。

### フェーズ 2: 3Dモデル（VRM）表示の実装
- **目標**: 画面上にVRMモデルを表示し、プログラムからボーンを回転できることを確認する。
- **タスク**:
  - `product/src/` 内に Three.js の描画キャンバスを実装。
  - サンプルのVRMファイルを読み込む処理の実装。
  - ボーン（例: 右肩、右肘）を回転させるヘルパー関数の作成。

### フェーズ 3: タイムラインUIとドラッグ編集の実装
- **目標**: タイムライン、再生ヘッド、モーションクリップを配置し、インタラクティブに操作できるようにする。
- **タスク**:
  - タイムラインルーラー（時間軸）の描画。
  - 再生ヘッドのドラッグ・シーク機能の実装。
  - クリップ要素（ドラッグで移動可能）の実装。

### フェーズ 4: データ連携と動作合成（MVP完了）
- **目標**: インポートした姿勢データJSONをタイムラインに連携し、再生ヘッドの動きに合わせてVRMモデルを動かす。
- **タスク**:
  - 姿勢データJSONフォーマットの定義と読み込み処理。
  - 再生ヘッドの位置（時間）に基づき、姿勢データから現在のボーン角度を計算・適用するインターポレータ（補間器）の実装。
  - 統合テストと受け入れ条件（AC）の検証。

---

## 2. 成果物配置計画 (product/ 配下の詳細)

- **UI/描画コード**:
  - `product/src/index.html` : メインエディタ画面
  - `product/src/styles.css` : プレミアムかつモダンなダッシュボードスタイル
  - `product/src/main.ts` : アプリケーションのエントリーポイント
  - `product/src/timeline.ts` : タイムラインUIおよび操作イベント処理
  - `product/src/viewer.ts` : Three.js および VRM レンダラー
  - `product/src/motion.ts` : 姿勢データの管理と補間処理
- **Tauriバックエンド**:
  - `product/src-tauri/` : ファイル保存やシステムI/OのRustコード

---

## 3. 進捗確認・管理方法
開発が進むごとに、本計画書のステータスを更新し、進捗状況を明確化します。
また、[監査官スキル](file:///c:/Users/user/Documents/dvlp_semi/logic_think/.agent/skills/SKILL.md#2-監査官-auditor) を通して、ポータルサイト（`management/08_Documentation_Portal/index.html`）を最新化します。
