FROM python:3.12-slim

WORKDIR /app
ENV PYTHONUNBUFFERED=1

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY static ./static
COPY data ./data

# Compile bytecode at build time: the runtime user can't write .pyc files, and a small
# instance would otherwise recompile thousands of SDK modules on every start.
RUN python -m compileall -q /usr/local/lib/python3.12/site-packages /app/app \
 && python -c "import time; t=time.time(); import app.server; print(f'app import ok in {time.time()-t:.1f}s')"

RUN useradd --create-home appuser && chown -R appuser /app/data
USER appuser

EXPOSE 8000
# --proxy-headers: behind Render's proxy, take the client IP from X-Forwarded-For (used by the rate limiter)
CMD ["sh", "-c", "echo \"starting uvicorn on port ${PORT:-8000}\" && exec uvicorn app.server:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips='*'"]
