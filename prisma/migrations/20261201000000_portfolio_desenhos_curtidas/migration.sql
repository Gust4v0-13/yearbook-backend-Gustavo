ALTER TABLE "Desenho"
  ADD COLUMN "descricao" VARCHAR(2000),
  ADD COLUMN "categoria" VARCHAR(80) NOT NULL DEFAULT 'Geral',
  ADD COLUMN "imagemPublicId" TEXT,
  ADD COLUMN "atualizadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE TABLE "Curtida" (
  "id" SERIAL NOT NULL,
  "desenhoId" INTEGER NOT NULL,
  "visitanteHash" CHAR(64) NOT NULL,
  "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Curtida_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Curtida_desenhoId_visitanteHash_key"
  ON "Curtida"("desenhoId", "visitanteHash");
CREATE INDEX "Curtida_desenhoId_idx" ON "Curtida"("desenhoId");

ALTER TABLE "Curtida"
  ADD CONSTRAINT "Curtida_desenhoId_fkey"
  FOREIGN KEY ("desenhoId") REFERENCES "Desenho"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
