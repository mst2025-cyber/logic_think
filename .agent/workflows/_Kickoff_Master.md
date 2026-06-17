---
name: Kickoff_Master
description: プロジェクトの要求定義から要件定義、作業計画の策定、ポータルサイトの自動生成までを自動連鎖させるキックオフワークフロー。
version: 1.0.0
rules_referenced:
  - .agent/rules/DIRECTORY_STRUCTURE.md
skills_used:
  - Requirements Analyst
  - Auditor
---

# キックオフワークフロー (_Kickoff_Master.md)

本ワークフローは、プロジェクトの立ち上げフェーズにおいて、要求のヒアリングから要件定義、作業計画の策定、および関係者向けのドキュメントポータル公開までの一連のプロセスを自動で連鎖させ、完結させるための実行指示書です。

本ワークフローを実行する際は、[DIRECTORY_STRUCTURE.md](file:///c:/Users/user/Documents/dvlp_semi/logic_think/.agent/rules/DIRECTORY_STRUCTURE.md) のディレクトリ分離原則（管理ドキュメントは `management/`、アプリ成果物は `product/`）を絶対に遵守してください。

---

## ワークフローの全体像と手順

```mermaid
graph TD
    Step1[1. 要求定義 Hearing & Vision] --> Step2[2. 要件定義 Specification]
    Step2 --> Step3[3. 作業計画書 Planning]
    Step3 --> Step4[4. ポータル自動生成 Portal Generation]
```

### 1. 要求定義 (Hearing & Vision)
- **概要**: ビジネス視点での深掘りヒアリングを実施し、プロジェクトの背景、目的、主要な期待値を整理します。
- **実行アクション**:
  1. ユーザーに対してビジネスゴール、課題、ペルソナ、必須の要件をヒアリングします。
  2. ヒアリングした結果を整理し、プロジェクトビジョンを明確化します。

### 2. 要件定義 (Specification)
- **概要**: 「要件分析官」スキルを起動し、整理された要求を具体的な要件に落とし込みます。
- **実行アクション**:
  1. [SKILL.md](file:///c:/Users/user/Documents/dvlp_semi/logic_think/.agent/skills/SKILL.md) に規定された「要件分析官 (Requirements Analyst)」の役割に切り替えます。
  2. MoSCoW法を用いて機能を優先順位付けし、具体的な受け入れ条件（AC）を策定します。
  3. 成果物として `management/01_Requirements.md` を出力します。
  4. **注意**: ドキュメント内で言及する実装コードの作成・配置先は、すべて `product/` ディレクトリ配下として計画してください。

### 3. 作業計画書 (Planning)
- **概要**: 要件定義をもとに、具体的な開発タスクとスケジュールを設計します。
- **実行アクション**:
  1. `management/01_Requirements.md` に基づき、タスクの分解、担当エージェント、マイルストーンを設定します。
  2. 成果物として `management/02_Planning.md` を作成します。
  3. **注意**: 作業計画書で定義されるソースコードやモジュール、インフラ等の配置場所は、完全に `product/` 構造に準拠したパスで記述してください。

### 4. ポータル自動生成 (Portal Generation)
- **概要**: 「監査官」スキルを起動し、管理ドキュメントを統合したポータルダッシュボードを生成・更新します。
- **実行アクション**:
  1. [SKILL.md](file:///c:/Users/user/Documents/dvlp_semi/logic_think/.agent/skills/SKILL.md) に規定された「監査官 (Auditor)」の役割に切り替えます。
  2. `management/` ディレクトリ内のすべてのドキュメント（`01_Requirements.md`、`02_Planning.md` など）を走査・解析します。
  3. 解析された情報をベースに、ダッシュボード HTML/CSS/JS を生成します。
  4. 成果物を `management/08_Documentation_Portal/index.html` に出力して公開状態にします。
