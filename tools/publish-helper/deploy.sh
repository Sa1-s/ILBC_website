#!/usr/bin/env bash
# Deploys the ILBC publish helper to Google Cloud. Run it in Google Cloud Shell from this folder:
#   bash deploy.sh
# It asks for the GitHub token once (typing is hidden) and stores it in Secret Manager.
set -euo pipefail
PROJECT="${PROJECT:-$(gcloud config get-value project 2>/dev/null)}"
REGION="${REGION:-asia-south1}"
NAME="ilbc-publish"
REPO="Sa1-s/ILBC_website"
ORIGINS="https://sa1-s.github.io"
ADMIN_HASH="c1a9787e3fb4c58d62d22891480cf4c6bd731cc79625007f88a30e666b8ae474"   # same login as the admin page
[ -z "$PROJECT" ] && { echo "No project selected. Run: gcloud config set project YOUR_PROJECT_ID"; exit 1; }
echo "Project: $PROJECT   Region: $REGION"

echo "1/4 Turning on the services the helper needs (first time can take a minute)…"
gcloud services enable cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com \
  artifactregistry.googleapis.com secretmanager.googleapis.com --project "$PROJECT"

echo "2/4 Storing secrets…"
if ! gcloud secrets describe ilbc-github-token --project "$PROJECT" >/dev/null 2>&1; then
  read -r -s -p "Paste the GitHub token (hidden) and press Enter, or just press Enter to use your 'gh auth login' sign-in: " TOK; echo
  if [ -z "$TOK" ]; then
    command -v gh >/dev/null || { echo "The gh tool is not installed here. Paste a token instead."; exit 1; }
    TOK=$(gh auth token 2>/dev/null) || true
    [ -z "$TOK" ] && { echo "Not signed in to GitHub yet. Run: gh auth login   then run this script again."; exit 1; }
    echo "   Using the GitHub sign-in from 'gh auth login'."
  fi
  printf %s "$TOK" | gcloud secrets create ilbc-github-token --data-file=- --project "$PROJECT"
else
  echo "   GitHub token already stored (to replace it: printf %s NEW_TOKEN | gcloud secrets versions add ilbc-github-token --data-file=-)"
fi
if ! gcloud secrets describe ilbc-session-key --project "$PROJECT" >/dev/null 2>&1; then
  openssl rand -hex 32 | tr -d '\n' | gcloud secrets create ilbc-session-key --data-file=- --project "$PROJECT"
fi

echo "3/4 Letting the helper read its secrets…"
PNUM=$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')
SA="${PNUM}-compute@developer.gserviceaccount.com"
for S in ilbc-github-token ilbc-session-key; do
  gcloud secrets add-iam-policy-binding "$S" --member="serviceAccount:$SA" \
    --role=roles/secretmanager.secretAccessor --project "$PROJECT" >/dev/null
done

echo "4/4 Deploying the helper…"
gcloud functions deploy "$NAME" --gen2 --runtime=nodejs20 --region="$REGION" --source=. \
  --entry-point=api --trigger-http --allow-unauthenticated --memory=256Mi --max-instances=3 \
  --set-secrets="GITHUB_TOKEN=ilbc-github-token:latest,SESSION_KEY=ilbc-session-key:latest" \
  --set-env-vars="^|^REPO=$REPO|ALLOWED_ORIGINS=$ORIGINS|ADMIN_HASH=$ADMIN_HASH" --project "$PROJECT"

URL=$(gcloud functions describe "$NAME" --gen2 --region="$REGION" --project "$PROJECT" --format='value(serviceConfig.uri)')
echo
echo "Done. Helper address:"
echo "   $URL"
echo "Send this address to Claude to switch the admin page over."
