# 006 — ML Strategy Lab & ONNX Export UI (frontend design)

- **Status:** draft
- **Date:** 2026-11-25
- **Backend (source of truth):** `Trading-bot-backend/specs/006-ml-strategy-lab/design.md`

## Intent

Give traders visibility and control over Machine Learning meta-labeling runs, walk-forward
validation metrics, drift guardrails, and zero-DLL `.onnx` EA exports attached to strategies from `003`.

## Goals

- Feature `ml-lab`: configure meta-labeling / triple-barrier training over an existing `003` strategy version and historical symbol window.
- Training & R&D `Trace` view: async job progress, purged walk-forward out-of-sample KPIs (`AppMetricCard`), cross-fold SHAP feature-stability chart (Plotly), and experiment lineage DAG.
- Model artifact & drift monitor: version list, `DI_threshold` out-of-distribution rejection rate, `expiration_hours` TTL countdown, and active/expired `AppBadge`.
- ONNX EA export: download verified `.onnx` bundle or packaged `.ex5` resource (`005` integration) after `onnxruntime` parity check passes.

## Non-goals

In-browser model training, uploading arbitrary untrusted `.pkl` binaries, or raw Python `eval()` editors.

## Done when

A user launches a purged walk-forward meta-labeling run on a `003` strategy, inspects SHAP stability
and out-of-sample metrics, sees live drift/TTL status, and downloads a verified ONNX artifact.
