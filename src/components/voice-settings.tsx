import Link from "next/link";
import { revokeVoiceToken } from "@/app/actions/voice";
import { formatDate } from "@/lib/format";
import { VOICE_EXAMPLE } from "@/lib/voice";
import { ActionButton } from "./confirm-button";
import { Icon } from "./icon";
import { Empty, Tile } from "./ui";
import { CopyButton, VoiceTokenCreator } from "./voice-tokens";

export type VoiceToken = { id: string; name: string; prefix: string; created_at: string; last_used_at: string | null };

const Step = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <li className="flex gap-3">
    <span className="flex size-6 flex-none items-center justify-center rounded-full bg-soft text-xs font-bold">{n}</span>
    <span className="min-w-0 pt-0.5">{children}</span>
  </li>
);

const Code = ({ children }: { children: React.ReactNode }) => (
  <code className="rounded-md bg-soft px-1.5 py-0.5 text-[13px] break-all">{children}</code>
);

function Guide({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <details className="group rounded-sub bg-soft/60 open:bg-transparent open:ring-1 open:ring-line">
      <summary className="flex cursor-pointer items-center gap-3 rounded-sub px-4 py-3.5 font-semibold hover:bg-soft">
        {icon}
        <span className="flex-1">{title}</span>
        <Icon name="caret-down" size={16} weight="regular" className="transition-transform group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-3 px-4 pt-1 pb-4 text-sm leading-relaxed">{children}</div>
    </details>
  );
}

/** Configuração do assistente de voz: chaves, endereço e passo a passo para iPhone e Android. */
export function VoiceSettings({ endpoint, tokens, ready }: { endpoint: string; tokens: VoiceToken[]; ready: boolean }) {
  return (
    <Tile span={4} className="flex flex-col gap-5 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex max-w-[64ch] flex-col gap-1.5">
          <h2 className="tile-title flex items-center gap-2">
            <Icon name="microphone" size={20} />
            Assistente de voz
          </h2>
          <p className="text-sm text-muted">
            Registre gastos falando com o celular, na hora em que acontecem. Diga o valor, o que foi e como pagou, por exemplo:
            “{VOICE_EXAMPLE}”, “300 no cartão nubank em 3x tênis” ou “recebi 850 de freela”.
          </p>
        </div>
        <Link href="/voz" className="btn btn-soft h-10 text-[13px]">
          <Icon name="microphone" size={15} />
          Testar agora
        </Link>
      </div>

      {!ready ? (
        <Empty>
          Para ativar, rode o arquivo <strong className="text-ink">supabase/schema.sql</strong> atualizado no SQL Editor do Supabase e
          recarregue esta página.
        </Empty>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <span className="field-label mb-0">Endereço para o atalho</span>
            <div className="flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 rounded-xl bg-soft px-3 py-2.5 text-[13px] break-all">{endpoint}</code>
              <CopyButton value={endpoint} />
            </div>

            <span className="field-label mt-2 mb-0">Chaves de acesso</span>
            {tokens.length ? (
              <ul className="flex flex-col">
                {tokens.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 border-t border-line py-2.5">
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-semibold">{t.name}</span>
                      <span className="truncate text-xs text-muted">
                        {t.prefix}… · criada em {formatDate(t.created_at)} ·{" "}
                        {t.last_used_at ? `usada em ${formatDate(t.last_used_at)}` : "nunca usada"}
                      </span>
                    </div>
                    <ActionButton
                      action={revokeVoiceToken.bind(null, t.id)}
                      confirm={`Revogar a chave "${t.name}"? O atalho que usa essa chave para de funcionar.`}
                      className="btn btn-danger h-9 px-3.5 text-[13px]"
                    >
                      Revogar
                    </ActionButton>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Nenhuma chave ainda. Gere uma para cada celular.</p>
            )}
            <VoiceTokenCreator />
          </div>

          <div className="flex flex-col gap-2.5">
            <Guide title="iPhone: “E aí Siri, registrar gasto”" icon={<Icon name="microphone" size={18} />}>
              <ol className="flex flex-col gap-2.5">
                <Step n={1}>Abra o app <strong>Atalhos</strong> e toque em <strong>+</strong> para criar um atalho.</Step>
                <Step n={2}>
                  Adicione a ação <strong>Ditar Texto</strong> e escolha o idioma <strong>Português (Brasil)</strong>.
                </Step>
                <Step n={3}>
                  Adicione <strong>Obter Conteúdo do URL</strong> com o endereço acima. Em <em>Mostrar Mais</em>: método{" "}
                  <strong>POST</strong>; em Cabeçalhos, <Code>Authorization</Code> com o valor <Code>Bearer SUA_CHAVE</Code>; em Corpo da
                  Solicitação, <strong>JSON</strong> com o campo <Code>texto</Code> = variável <strong>Texto Ditado</strong>.
                </Step>
                <Step n={4}>
                  Adicione <strong>Falar Texto</strong> com <strong>Conteúdo do URL</strong> (a Siri lê a confirmação).
                </Step>
                <Step n={5}>
                  Dê o nome <strong>Registrar gasto</strong>. Pronto: “E aí Siri, registrar gasto” → “45 e 90 no mercado no pix”.
                </Step>
              </ol>
              <p className="text-xs text-muted">
                Funciona com a tela bloqueada e no Apple Watch. Também dá para colocar o atalho no Botão de Ação ou na tela de bloqueio.
              </p>
            </Guide>

            <Guide title="Android: app na tela inicial (mais simples)" icon={<Icon name="microphone" size={18} />}>
              <ol className="flex flex-col gap-2.5">
                <Step n={1}>
                  Abra o Gastos no <strong>Chrome</strong>, toque em <strong>⋮</strong> e em <strong>Instalar app</strong> (ou{" "}
                  <em>Adicionar à tela inicial</em>).
                </Step>
                <Step n={2}>
                  Segure o ícone do Gastos e arraste o atalho <strong>Registrar por voz</strong> para a tela inicial. Um toque e ele já
                  começa a ouvir.
                </Step>
                <Step n={3}>
                  Pelo assistente: “Ok Google, abrir Gastos” e toque em <strong>Registrar por voz</strong> no menu Mais. Na primeira vez,
                  permita o microfone.
                </Step>
              </ol>
              <p className="text-xs text-muted">Não precisa de chave: usa o login do próprio app.</p>
            </Guide>

            <Guide title="Android: sem abrir o app (HTTP Shortcuts)" icon={<Icon name="lightning" size={18} />}>
              <ol className="flex flex-col gap-2.5">
                <Step n={1}>
                  Instale o app gratuito <strong>HTTP Shortcuts</strong> na Play Store.
                </Step>
                <Step n={2}>
                  Em Variáveis, crie uma do tipo <strong>Texto</strong> chamada <Code>fala</Code>, que pede o valor ao executar. Na caixa
                  que abrir, use o microfone do teclado para ditar.
                </Step>
                <Step n={3}>
                  Crie um atalho: método <strong>POST</strong>, o endereço acima, cabeçalho <Code>Authorization</Code> ={" "}
                  <Code>Bearer SUA_CHAVE</Code> e corpo personalizado <Code>{'{"texto": "{{fala}}"}'}</Code> do tipo{" "}
                  <Code>application/json</Code>.
                </Step>
                <Step n={4}>Em Resposta, escolha mostrar como aviso (toast) e adicione o atalho à tela inicial.</Step>
              </ol>
            </Guide>
          </div>
        </div>
      )}
    </Tile>
  );
}
