from fastapi import Request
from fastapi.responses import StreamingResponse
import anyio
from backend.schemas.chat_schemas import MessageIn,StreamEvent,MessageRole
import uuid
from backend.repository.chat_respository import (
    store_message,
)
from database.database import AsyncSessionLocal

def _stream_chat_response(request: Request, user_message: str, thread_id: uuid.UUID, user_id: uuid.UUID) -> StreamingResponse:
    async def sse_generator():
        full_response: list[str] = []
        checkpoint_id = None
        try:
            async for reposne_data in request.app.state.agent.stream(
                user_message=user_message,
                thread_id=thread_id,
                user_id=user_id
            ):
                if reposne_data.get("type") == "thinking" and reposne_data.get("token"):
                    yield f"data: {StreamEvent(type='thinking', content=reposne_data['token'], thread_id=thread_id).model_dump_json()}\n\n"
                elif reposne_data.get("token"):
                    full_response.append(reposne_data["token"])
                    yield f"data: {StreamEvent(type='token', content=reposne_data['token'], thread_id=thread_id).model_dump_json()}\n\n"
                if reposne_data.get("checkpoint_id"):
                    checkpoint_id = reposne_data["checkpoint_id"]
            yield f"data: {StreamEvent(type='done', content='', thread_id=thread_id).model_dump_json()}\n\n"

        except Exception as e:
            yield f"data: {StreamEvent(type='error', content=str(e), thread_id=thread_id).model_dump_json()}\n\n"

        finally:
            assistant_text = "".join(full_response).strip()
            if assistant_text:
                with anyio.CancelScope(shield=True):
                    async with AsyncSessionLocal() as session:
                        await store_message(
                            db=session,
                            message_input=MessageIn(
                                thread_id=thread_id,
                                role=MessageRole.ASSISTANT,
                                content=assistant_text,
                                checkpoint=checkpoint_id,
                            ),
                            user_id=user_id,
                        )

    return StreamingResponse(sse_generator(), media_type="text/event-stream")