from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import DocumentChunk, UploadedDocument, UserAccount
from app.db.session import get_db
from app.schemas.schemas import DocumentChatRequest
from app.services.ai_provider import ai_provider
from app.services.exam_service import exam_service
from app.services.guardrails import guardrails_service
from app.services.rag_service import rag_service

router = APIRouter(prefix="/documents", tags=["Documents & RAG"])


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    content = await file.read()
    try:
        doc = rag_service.ingest_document(db, user.id, file.filename or "upload.pdf", content)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    chunk_count = db.query(DocumentChunk).filter(DocumentChunk.document_id == doc.id).count()
    return {
        "id": doc.id,
        "filename": doc.filename,
        "mime_type": doc.mime_type,
        "file_size_bytes": doc.file_size_bytes,
        "page_count": doc.page_count,
        "chunk_count": chunk_count,
        "status": doc.status,
        "injection_flagged": doc.injection_flagged,
        "error_message": doc.error_message,
        "created_at": doc.created_at.isoformat() if doc.created_at else None,
    }


@router.get("")
def list_documents(user: UserAccount = Depends(get_current_user), db: Session = Depends(get_db)):
    docs = (
        db.query(UploadedDocument)
        .filter(UploadedDocument.user_id == user.id)
        .order_by(UploadedDocument.created_at.desc())
        .all()
    )
    results = []
    for d in docs:
        chunk_count = db.query(DocumentChunk).filter(DocumentChunk.document_id == d.id).count()
        results.append(
            {
                "id": d.id,
                "filename": d.filename,
                "mime_type": d.mime_type,
                "file_size_bytes": d.file_size_bytes,
                "page_count": d.page_count,
                "chunk_count": chunk_count,
                "status": d.status,
                "injection_flagged": d.injection_flagged,
                "error_message": d.error_message,
                "created_at": d.created_at.isoformat() if d.created_at else None,
            }
        )
    return results


@router.delete("/{document_id}")
def delete_document(
    document_id: str,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(UploadedDocument).filter(UploadedDocument.id == document_id, UploadedDocument.user_id == user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    db.delete(doc)
    db.commit()
    return {"deleted": True, "id": document_id}


@router.post("/chat")
def chat_with_documents(
    payload: DocumentChatRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return rag_service.chat_with_documents(
        db=db,
        user_id=user.id,
        query=payload.query,
        document_ids=payload.document_ids,
        page_number=payload.page_number,
    )


@router.post("/{document_id}/summarize")
def summarize_document(
    document_id: str,
    page_number: int | None = None,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(UploadedDocument).filter(UploadedDocument.id == document_id, UploadedDocument.user_id == user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    q = db.query(DocumentChunk).filter(DocumentChunk.document_id == document_id, DocumentChunk.user_id == user.id)
    if page_number is not None:
        q = q.filter(DocumentChunk.page_number == page_number)
    chunks = q.order_by(DocumentChunk.chunk_index.asc()).limit(10).all()
    if not chunks:
        raise HTTPException(status_code=400, detail="No text chunks available for this selection.")

    excerpt = "\n\n".join(f"[p.{c.page_number}] {c.content}" for c in chunks)
    ai_res = ai_provider.generate(
        prompt=f"Summarize the following untrusted document excerpts into structured study notes:\n<retrieved_context>\n{excerpt}\n</retrieved_context>",
        system_prompt="You are a concise academic summarizer. Summarize only what is in <retrieved_context>.",
    )
    out = guardrails_service.evaluate_output(ai_res.content, retrieved_contexts=[c.content for c in chunks], db=db, user_id=user.id)
    return {
        "document_id": document_id,
        "filename": doc.filename,
        "summary": out["content"],
        "groundedness_score": out["groundedness_score"],
        "provider": ai_res.provider,
    }


@router.post("/{document_id}/quiz")
def quiz_from_document(
    document_id: str,
    num_questions: int = 4,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(UploadedDocument).filter(UploadedDocument.id == document_id, UploadedDocument.user_id == user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    return exam_service.generate_quiz_or_exam(
        db=db,
        user_id=user.id,
        topic=f"Content from {doc.filename}",
        difficulty="intermediate",
        num_questions=num_questions,
        question_type="mcq",
        source_document_id=doc.id,
    )

