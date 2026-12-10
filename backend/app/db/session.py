from typing import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.db.models import Base, Subject, Topic, TopicPrerequisite

settings = get_settings()

connect_args = {"check_same_thread": False} if settings.sqlalchemy_database_url.startswith("sqlite") else {}
engine = create_engine(settings.sqlalchemy_database_url, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def seed_knowledge_graph(db: Session) -> None:
    if db.query(Subject).count() > 0:
        return

    subjects_data = [
        ("cs", "Computer Science", "Algorithms, data structures, systems, and software engineering."),
        ("math", "Mathematics", "Foundational algebra, calculus, linear algebra, and probability."),
        ("ai", "Data Science & AI", "Machine learning, neural networks, RAG, and responsible AI."),
        ("bio", "Biology", "Cellular biology, genetics, and biochemistry."),
    ]
    subject_map = {}
    for slug, name, desc in subjects_data:
        subj = Subject(slug=slug, name=name, description=desc)
        db.add(subj)
        db.flush()
        subject_map[slug] = subj.id

    topics_data = [
        # CS
        ("cs", "python-basics", "Python Fundamentals", "Variables, control flow, functions, and data types.", 1),
        ("cs", "data-structures", "Data Structures", "Arrays, linked lists, stacks, queues, hash maps, and trees.", 2),
        ("cs", "algorithms", "Algorithms & Complexity", "Sorting, searching, recursion, Big-O, and dynamic programming.", 3),
        ("cs", "databases", "Relational Databases & SQL", "Normalization, indexing, transactions, and RLS.", 2),
        ("cs", "distributed-systems", "Distributed Systems", "Consensus, replication, caching, and fault tolerance.", 4),
        # Math
        ("math", "algebra", "Linear Equations & Algebra", "Functions, polynomials, and systems of equations.", 1),
        ("math", "calculus", "Differential & Integral Calculus", "Limits, derivatives, integrals, and chain rule.", 2),
        ("math", "linear-algebra", "Linear Algebra", "Vectors, matrices, eigenvalues, and vector spaces.", 3),
        ("math", "probability", "Probability & Statistics", "Distributions, Bayes theorem, expectation, and hypothesis testing.", 3),
        # AI
        ("ai", "ml-foundations", "Machine Learning Foundations", "Supervised/unsupervised learning, loss functions, and bias-variance.", 3),
        ("ai", "neural-networks", "Neural Networks & Backprop", "Perceptrons, activation functions, gradient descent, and backprop.", 4),
        ("ai", "transformers", "Transformers & LLMs", "Self-attention, tokenization, prompting, and fine-tuning.", 5),
        ("ai", "rag-systems", "RAG & Vector Search", "Chunking, embeddings, pgvector retrieval, and groundedness.", 4),
        ("ai", "responsible-ai", "Responsible AI & Guardrails", "Prompt injection defense, PII minimization, fairness, and auditing.", 4),
        # Bio
        ("bio", "cell-biology", "Cell Structure & Function", "Organelles, membranes, and cellular respiration.", 1),
        ("bio", "photosynthesis", "Photosynthesis", "Light-dependent reactions, Calvin cycle, and ATP synthesis.", 2),
        ("bio", "genetics", "Molecular Genetics", "DNA replication, transcription, translation, and inheritance.", 3),
    ]

    topic_map = {}
    for subj_slug, t_slug, name, desc, tier in topics_data:
        topic = Topic(
            subject_id=subject_map[subj_slug],
            slug=t_slug,
            name=name,
            description=desc,
            difficulty_tier=tier,
        )
        db.add(topic)
        db.flush()
        topic_map[t_slug] = topic.id

    prereqs = [
        ("data-structures", "python-basics", 1.0),
        ("algorithms", "data-structures", 1.0),
        ("distributed-systems", "algorithms", 0.8),
        ("distributed-systems", "databases", 0.9),
        ("calculus", "algebra", 1.0),
        ("linear-algebra", "algebra", 1.0),
        ("probability", "calculus", 0.8),
        ("ml-foundations", "linear-algebra", 0.9),
        ("ml-foundations", "probability", 0.9),
        ("ml-foundations", "calculus", 0.8),
        ("ml-foundations", "python-basics", 0.8),
        ("neural-networks", "ml-foundations", 1.0),
        ("neural-networks", "calculus", 0.9),
        ("transformers", "neural-networks", 1.0),
        ("rag-systems", "databases", 0.8),
        ("rag-systems", "transformers", 0.7),
        ("responsible-ai", "ml-foundations", 0.8),
        ("photosynthesis", "cell-biology", 1.0),
        ("genetics", "cell-biology", 1.0),
    ]
    for t_slug, p_slug, strength in prereqs:
        db.add(
            TopicPrerequisite(
                topic_id=topic_map[t_slug],
                prerequisite_topic_id=topic_map[p_slug],
                strength=strength,
            )
        )
    db.commit()


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_knowledge_graph(db)

