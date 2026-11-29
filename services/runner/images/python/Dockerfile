FROM python:3.12-slim

ENV PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

RUN python -m pip install --no-cache-dir pytest==8.3.4 \
    && useradd --uid 65532 --no-create-home --shell /usr/sbin/nologin runner

USER 65532:65532
WORKDIR /workspace
ENTRYPOINT ["python"]
