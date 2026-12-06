-- Origem do cadastro importado (ex.: "osm:node/123"), para não duplicar ao importar de novo.
ALTER TABLE "c10_businesses" ADD COLUMN "source_ref" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "c10_businesses_city_id_source_ref_key" ON "c10_businesses"("city_id", "source_ref");
