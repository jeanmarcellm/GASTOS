import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { Tile, TileGrid } from "@/components/ui";
import { VoiceCapture } from "@/components/voice-capture";

export const metadata: Metadata = { title: "Registrar por voz" };

export default async function VoicePage({ searchParams }: PageProps<"/voz">) {
  const { ouvir } = await searchParams;
  return (
    <>
      <PageHeader title="Registrar por voz" subtitle="Fale o valor, o que foi e como pagou. A data é hoje (ou diga “ontem”)." />
      <TileGrid>
        <Tile span={4} className="flex justify-center px-6 py-12">
          <VoiceCapture autoStart={ouvir === "1"} />
        </Tile>
      </TileGrid>
    </>
  );
}
