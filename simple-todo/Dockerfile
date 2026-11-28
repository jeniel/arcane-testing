FROM python:3.13-alpine
WORKDIR /app
COPY app.py .
COPY static ./static

RUN adduser -D appuser && mkdir /data && chown appuser /data
USER appuser

ENV DATA_DIR=/data PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/health')"
CMD ["python", "app.py"]
