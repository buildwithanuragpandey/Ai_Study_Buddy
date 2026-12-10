# Production Environment Variables

Never commit real secrets. Set these in **Render** (Backend) and **Vercel** (Frontend).

## Backend (Render)
| Variable | Required | Description |
|---|---|---|
| `APP_ENV` | Yes | `production` |
| `JWT_SECRET` | Yes | Long random 32+ byte secret |
| `CORS_ORIGINS` | Yes | Comma-separated Vercel URL(s), e.g. `https://ai-study-buddy.vercel.app` |
| `RATE_LIMIT_PER_MINUTE` | No | Default `60` |
| `MAX_UPLOAD_SIZE_MB` | No | Default `20` |
| `SUPABASE_URL` | Yes (prod) | Supabase Project URL |
| `SUPABASE_ANON_KEY` | Yes (prod) | Supabase `anon` public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (prod) | Backend-only service role key (never expose to frontend) |
| `DATABASE_URL` | Yes (prod) | Supabase PostgreSQL connection string |
| `AI_PRIMARY_PROVIDER` | No | `auto`, `watsonx`, or `groq` |
| `GROQ_API_KEY` | Optional | Groq API key |
| `GROQ_MODEL_ID` | No | Default `llama-3.3-70b-versatile` |
| `WATSONX_API_KEY` | Optional | IBM Cloud API key |
| `WATSONX_PROJECT_ID` | Optional | IBM watsonx.ai project ID |
| `WATSONX_URL` | No | Default `https://us-south.ml.cloud.ibm.com` |
| `WATSONX_MODEL_ID` | No | Default `ibm/granite-3-8b-instruct` |
| `WATSONX_GUARDIAN_MODEL_ID` | No | Default `ibm/granite-guardian-3-8b` |

## Frontend (Vercel)
| Variable | Required | Description |
|---|---|---|
| `VITE_API_BASE_URL` | Yes | `https://<your-render-service>.onrender.com/api/v1` |
| `VITE_SUPABASE_URL` | Optional | Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | Optional | Supabase `anon` key (never `SERVICE_ROLE_KEY`) |

