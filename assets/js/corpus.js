// What the evidence map searches. Text is taken from the résumé or the project's README; keep it that way.
const PDF = '/resume/Madhavan-P-Resume.pdf', GH = 'https://github.com/Madhavan20906/';
const readme = (repo) => `${GH}${repo}/blob/main/README.md`;
const cv = (p, t) => ({ p, t, src: 'Résumé', href: PDF });
const md = (p, t, name, repo) => ({ p, t, src: `${name} README`, href: readme(repo) });

export const docs = [
  md('raftkv', 'A fault-tolerant key-value store in Go, replicated with Raft. Every node is its own process, nodes talk over gRPC, state lives in an fsynced write-ahead log with snapshots, and the whole thing is tested for linearizability', 'RaftKV', 'RaftKV'),
  md('raftkv', 'Survives real crashes: 5 runs of 60 s on 5 nodes under kill -9, network partitions and full disks, 649,134 operations, 0 linearizability violations.', 'RaftKV', 'RaftKV'),
  md('raftkv', 'Deterministic simulator with crashes, partitions, message loss and reordering: 30,000 seeds, 0 failures.', 'RaftKV', 'RaftKV'),
  md('lsmdb', 'An embedded key-value storage engine: a log-structured merge tree with a write-ahead log, a skip-list memtable, immutable SSTables, background leveled compaction, MVCC snapshots, and a C ABI. Written from scratch in Rust.', 'LSMDB', 'LSMDB'),
  md('lsmdb', 'Crash safety is proven by fault-injection tests that drop unsynced data on a simulated power cut. Removing any one of its seven fsyncs is caught by the tests.', 'LSMDB', 'LSMDB'),
  md('tinyserve', 'A small LLM inference engine written from scratch in Python, PyTorch and Triton: a paged KV cache, continuous batching with chunked prefill and preemption, Triton kernels, speculative decoding and an OpenAI-compatible server.', 'tinyserve', 'tinyserve'),
  md('tinyserve', 'KV cache memory waste falls from 61.65% with one slab per sequence to 0.94% with paged blocks of 16.', 'tinyserve', 'tinyserve'),
  md('verity', 'Verity checks every reference in an academic essay against the scholarly record: that a citation exists and is not fake or fabricated, and that its title, authors, year and venue are accurate.', 'Verity', 'Verity'),
  md('verity', 'Judges whether a cited source supports the claim, using language inference with DeBERTa-v3 and an LLM only when that is unsure. A person reviews every verdict.', 'Verity', 'Verity'),
  md('tandem', 'Measured 285 tasks on a mid-range laptop to decide which run on the device with Gemini Nano and which go to the cloud.', 'Tandem', 'Tandem'),
  md('tandem', 'A privacy guard redacts Indian identifiers before any cloud call. Adversarial leaks fell from 108 to 2 on a 263-case corpus.', 'Tandem', 'Tandem'),
  cv('sentinelmesh', 'Built a governance runtime where access is decided in deterministic code, never by the LLM: 11 API routes, 3 scoped sub-agents and a read-only counterfactual "Policy Twin".'),
  cv('sentinelmesh', 'Achieved zero unauthorized approvals across 50,000 randomized access attempts and 600 adversarial route-level attacks.'),
  cv('sentinelmesh', 'Engineered bounded recovery (20s timeout, 2 retries) that returned schema-valid output in 6,000 of 6,000 fault-injected calls.'),
  md('sentinelmesh', 'Authorization decisions are made in plain Python, never inferred by the LLM.', 'SentinelMesh', 'SentinelMesh-Governance-Platform'),
  md('grant-guardian', 'When foundational literature is retracted, traces which grants rest on retracted papers, isolates direct retractions from grant bibliographies, and routes ambiguous cases to the investigator.', 'Grant Guardian', 'Grant-Guardian'),
  cv('grant-guardian', 'Built an autonomous agent with 10 tools across 4 registries (Crossref, Retraction Watch, OpenAlex, PubMed).'),
  cv('grant-guardian', 'Auto-quarantines direct retractions and escalates second-order contamination to a human instead of guessing.'),
  cv('grant-guardian', '8-worker pool scans references 6.25x faster (benchmarked under simulated registry latency); a 90-test suite enforces the safety policy, with HMAC-SHA256 provenance receipts.'),
  cv('proofpilot', 'Built a decision workspace where humans and AI agents evaluate options together: 13 WebMCP tools sit on a deterministic scoring engine, and 10,000 recalculations produced identical output.'),
  cv('proofpilot', 'Agents can only propose changes; every mutation requires human approval.'),
  cv('proofpilot', 'Sensitivity analysis ranks the 3 candidate options under weighted criteria: the top pick flips at a 41% privacy weight, and each option ranks first under at least one preset scenario.'),
  cv('copilot', 'Built an enterprise AI copilot that routes employee requests across 8 specialized LangGraph agents (planning, retrieval, reasoning, reports, code, meetings, workflows, analytics) on FastAPI and Next.js.'),
  cv('copilot', 'Designed hybrid retrieval: Qdrant dense search plus BM25 fused via RRF, then cross-encoder rerank, backed by a Neo4j knowledge graph.'),
  cv('copilot', 'Secured with 5-role JWT RBAC; Celery pipelines ingest 8 file types; packaged with Docker Compose and Kubernetes manifests.'),
  cv('aimlp', 'Validated AIMLP on 3 dataset shapes, a live PostgreSQL registry (rollback confirmed via raw psql), 12 MLflow runs read back independently and browser-driven end-to-end runs.'),
  md('aimlp', 'the same inputs that previously produced "Good" health despite 45% of features drifting now correctly produce "Average,"', 'AIMLP', 'AIMLP-Adaptive-AI-Model-Lifecycle-Platform'),
  cv('aimlp', 'Built AIMLP, an adaptive MLOps platform (FastAPI, React, PostgreSQL, MLflow) that ranks 12 algorithms (incl. XGBoost, LightGBM, CatBoost) on any CSV'),
  cv('stockbot', 'Built StockBot, a PyTorch trading system fusing 3 signal sources (LSTM with attention, PPO agent, FinBERT sentiment) into Buy/Sell/Hold signals, sized by Markowitz optimization and scored by an event-driven backtester (Sharpe, Sortino, drawdown, VaR/CVaR).'),
  cv('voice', 'Built a hybrid Android voice assistant (Kotlin + C++/JNI) with 2 inference backends that auto-switch on connectivity: Groq Llama 3.3 70B online, on-device Qwen3-1.7B (Q4_K_M) via llama.cpp offline; voice I/O drives 4 system actions (apps, calls, WhatsApp, web search).'),
  cv('experience', 'Shipped a React (Vite) + Flask AI chat and project-scaffold generator that returns downloadable ZIP starters (React + Flask), packaged with Docker Compose and deployed on Render.'),
  cv('experience', 'Owned end-to-end delivery of features on a MERN/Angular stack, from UI to Node.js/Express REST APIs and MongoDB models.'),
  cv('recognition', 'Won the Special Mention Award at the OneAquaHealth International Hackathon ($250 prize).'),
  cv('recognition', 'LeetCode Knight with 900+ problems solved and 3,000+ more across CodeChef, SkillRack and HackerRank.'),
  cv('education', 'B.E. in Computer Science and Engineering, Chennai Institute of Technology, 2024 - 2028. CGPA: 8.39'),
];

// How each résumé skill is written in the wild. Keys match the labels in the map.
export const patterns = {
  Go: /\bgolang\b|\bGo\b(?=[,.;/)]| (and|or|developer|services))/, Rust: /\brust\b/i, gRPC: /\bgrpc\b/i, Triton: /\btriton\b/i,
  'Distributed systems': /distributed (systems?|databases?|computing)|\bconsensus\b|\braft\b/i, 'Storage engines': /storage engines?|\blsm\b|rocksdb|leveldb/i, 'LLM serving': /\bvllm\b|(llm|model) (serving|inference)|inference (engine|optimi[sz]ation)|kv[- ]cache/i,
  'Google ADK': /\bgoogle adk\b|agent development kit|\badk\b/i, LangGraph: /lang\s?graph|langchain/i, 'AWS Strands': /\bstrands\b/i,
  'Hybrid RAG': /\brag\b|retrieval[- ]augmented|vector (db|database|search|store)|qdrant|\bbm25\b|hybrid (search|retrieval)|semantic search/i,
  WebMCP: /\b(web)?mcp\b|model context protocol/i, Gemini: /\bgemini\b/i, Groq: /\bgroq\b/i, 'AWS Bedrock': /\bbedrock\b/i,
  PyTorch: /py\s?torch/i, LSTM: /\blstms?\b/i, 'Reinforcement learning': /reinforcement learning|\bppo\b/i, MLflow: /ml\s?flow|\bmlops\b/i, 'llama.cpp': /llama\.cpp|on-device/i,
  Python: /\bpython\b/i, 'C++': /c\+\+/i, TypeScript: /type\s?script/i, SQL: /\bsql\b/i, Kotlin: /\bkotlin\b/i,
  FastAPI: /fast\s?api/i, Flask: /\bflask\b/i, 'Node.js and Express': /\bnode(\.?js)?\b|\bexpress(\.?js)?\b/i, 'JWT and RBAC': /\bjwt\b|\brbac\b|role[- ]based access|access control/i, Celery: /\bcelery\b/i,
  React: /\breact(\.?js)?\b(?! native)/i, 'Next.js': /next\.?js/i, Angular: /\bangular\b/i, 'MERN stack': /\bmern\b/i, Android: /\bandroid\b/i,
  PostgreSQL: /postgres/i, MongoDB: /\bmongo/i, Firestore: /firestore|firebase/i, Neo4j: /neo4j|knowledge graph|graph database/i, 'GCP Cloud Run': /\bgcp\b|google cloud|cloud run/i,
  Docker: /\bdocker\b|containeri[sz]/i, Kubernetes: /kubernetes|\bk8s\b/i, Vitest: /\bvitest\b/i,
  FAISS: /\bfaiss\b/i, TensorFlow: /tensorflow/i, MediaPipe: /mediapipe/i, Java: /\bjava\b/i, 'React Native': /react native/i, MySQL: /\bmysql\b/i, 'AWS EC2, S3, Lambda': /\baws\b|\bec2\b|\bs3\b|\blambda\b/i,
};

// Common asks that are not in my work, so a pasted job description gets a straight answer.
export const absent = {
  'C#': /c#|\.net\b/i, Scala: /\bscala\b/i, Ruby: /\bruby\b/i, PHP: /\bphp\b/i, Swift: /\bswift\b/i, R: /\bR\b(?=[,.;/)]| (and|or|programming))/,
  Spark: /\b(py)?spark\b/i, Kafka: /\bkafka\b/i, Airflow: /\bairflow\b/i, Databricks: /databricks/i, Snowflake: /snowflake/i, dbt: /\bdbt\b/i, Redis: /\bredis\b/i, Elasticsearch: /elastic\s?search/i,
  Terraform: /terraform/i, Azure: /\bazure\b/i, SageMaker: /sagemaker/i, 'Vertex AI': /vertex ai/i, Kubeflow: /kubeflow/i, Ray: /\bRay\b/, CUDA: /\bcuda\b/i, JAX: /\bjax\b/i,
  'Hugging Face': /hugging\s?face/i, LlamaIndex: /llama\s?index/i, CrewAI: /crew\s?ai/i, AutoGen: /\bautogen\b/i, 'OpenAI API': /openai/i, 'Vue.js': /\bvue(\.?js)?\b/i, Svelte: /svelte/i, GraphQL: /graphql/i, Django: /django/i, 'Spring Boot': /spring( boot)?\b/i, Tableau: /tableau/i, 'Power BI': /power\s?bi/i, 'Computer vision': /computer vision/i,
};
