FROM postgres:16

ARG PG_MAJOR=16

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    build-essential \
    ca-certificates \
    git \
    postgresql-server-dev-${PG_MAJOR} \
    flex \
    bison \
  && rm -rf /var/lib/apt/lists/*

RUN git clone --depth 1 https://github.com/pgvector/pgvector.git /tmp/pgvector \
  && make -C /tmp/pgvector \
  && make -C /tmp/pgvector install \
  && rm -rf /tmp/pgvector

# TARGET THE PG16 BRANCH SPECIFICALLY
RUN git clone --depth 1 --branch PG16 https://github.com/apache/age.git /tmp/age \
  && make -C /tmp/age PG_CONFIG=/usr/lib/postgresql/${PG_MAJOR}/bin/pg_config install \
  && rm -rf /tmp/age

RUN apt-get purge -y --auto-remove \
    build-essential \
    git \
    postgresql-server-dev-${PG_MAJOR} \
    flex \
    bison \
  && rm -rf /var/lib/apt/lists/*