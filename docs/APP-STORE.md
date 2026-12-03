# Publicação na App Store

Material para preencher o App Store Connect. Os textos podem ser colados como estão; mantenha-os
alinhados com o comportamento real do app (sem metas automáticas, sem conversões, sem recomendações
clínicas). A versão 1.0 (build 3, só pt-BR, sem leitura por foto) foi aprovada e liberada em 08/10/2026.
A 1.1.0 (build 6: inglês, idioma em Mais → Idioma) foi aprovada e publicada, mas saiu SEM o cadastro
de medicamento por foto, porque o build foi gerado num clone sem `.env` (ver TESTFLIGHT.md). A 1.1.1 (build 7),
só para incluir a leitura por foto, foi enviada à revisão em 13/10/2026; a Apple não aceita build novo
numa versão já aprovada, por isso o `version` sobe. A próxima é a **1.1.2 (build 9)**: corrige a roleta
de horário do iOS, que ficava escondida atrás do botão “Próximo” na avaliação, e os botões do lembrete
(“Bebi”, “Tomei”, “Lembrar depois”) passam a registrar sem abrir o app. O build 8 (só a roleta) foi
enviado em 14/10/2026 e substituído pelo 9 antes da revisão. A 1.2.0 (build 10) trouxe “A cada X dias”.
A **1.3.0 (build 11)** adiciona o módulo opcional **Minha saúde** (histórico de consultas, vacinas,
cirurgias, exames, procedimentos e episódios; leitura de documentos por foto; “Mostrar ao médico” com PDF;
backup e restauração em arquivo). Tudo do módulo fica só no aparelho; só a leitura por foto sai dele, com
consentimento próprio. Na ficha, use “histórico de saúde”, nunca “prontuário eletrônico” ou “diagnóstico”.
O build 5 foi rejeitado pela Apple (2.1.0, crash na abertura em iPadOS 27): compilado com o Xcode 27 sem
adotar o ciclo de vida por cenas (UIScene). Corrigido com `expo-build-properties` → `ios.enableSceneSupport`
em `app.config.ts`; ver [TESTFLIGHT.md](TESTFLIGHT.md).
Veja [Atualizar a versão publicada](#atualizar-a-versão-publicada) no fim deste arquivo.

## Páginas públicas (GitHub Pages)

A Apple exige uma **URL de política de privacidade** e uma **URL de suporte**. As duas páginas
estão nesta pasta: `docs/privacidade.html` e `docs/index.html`. Para publicá-las:

1. No GitHub, abra **Settings → Pages** do repositório.
2. Em *Build and deployment*, escolha **Deploy from a branch**, branch `main`, pasta `/docs`, e salve.
3. Em alguns minutos as páginas ficam em:
   - suporte: `https://vendra74.github.io/WaterApp/` (inglês: `https://vendra74.github.io/WaterApp/en/`)
   - privacidade: `https://vendra74.github.io/WaterApp/privacidade.html` (inglês: `https://vendra74.github.io/WaterApp/en/privacy.html`)
4. Troque `CONTATO@EXEMPLO.COM` nas duas páginas pelo e-mail de contato que vai constar na loja.

## Ficha da loja (App Store Connect → Cuidar → Distribuição → 1.0 Preparar para envio)

| Campo | Valor |
|---|---|
| Nome | Cuidar: água e remédios (já definido ao criar o app; 30 caracteres no máximo) |
| Subtítulo (30) | Lembretes de água e medicamentos |
| Categoria principal | Saúde e fitness |
| Categoria secundária | Utilitários (evite “Medicina”: a diretriz 5.1.3 impõe exigências extras a essa categoria, e o app se declara apoio à rotina) |
| Idioma principal | Português (Brasil) |
| Preço | Grátis |
| Disponibilidade | Brasil e Estados Unidos (o app segue o idioma do aparelho, e a pessoa pode fixar português ou inglês em Mais → Idioma) |
| Classificação etária | Responda “Nenhum” a tudo, exceto **Informações médicas/tratamento: Infrequente/Leve**. Resultado esperado: 4+ (ou 12+, conforme o questionário atual da Apple). |
| Direitos autorais | 2026 André Luiz Machado Vendramini |
| URL de suporte | `https://vendra74.github.io/WaterApp/` |
| URL de privacidade | `https://vendra74.github.io/WaterApp/privacidade.html` |

### Palavras-chave (até 100 caracteres, separadas por vírgula)

```
água,hidratação,remédio,medicamento,lembrete,idoso,idosos,cuidador,saúde,rotina,alarme,dose
```

### Texto promocional (até 170 caracteres, pode mudar sem novo build)

```
Letras grandes, botões fáceis e lembretes que tocam na hora certa, mesmo com a tela bloqueada.
```

### Descrição (até 4000 caracteres)

```
O Cuidar ajuda a manter a rotina de hidratação e a lembrar dos medicamentos, com uma tela simples, letras grandes e botões fáceis de tocar. Foi pensado para pessoas idosas e para quem cuida delas.

LEMBRETES DE MEDICAMENTOS
• Cadastre cada remédio com horários e dose.
• Se quiser, preencha o cadastro pela foto da receita ou da caixa, como um rascunho que você confere antes de salvar.
• O lembrete chega no horário, inclusive com a tela bloqueada.
• Confirme, adie ou pule a dose com um toque, direto na notificação.
• Veja o que ainda falta no dia na tela Hoje.

LEMBRETES DE ÁGUA
• Escolha os horários e a frequência dos lembretes.
• Registre a água com um toque e acompanhe o dia.
• Os lembretes de água ficam silenciosos no Não Perturbe; os de medicamento, não.

FEITO PARA SER FÁCIL
• Letras ampliáveis e alto contraste.
• Leitura em voz alta da tela Hoje.
• Botão “Preciso de ajuda” que liga para os contatos que você escolher.

MINHA SAÚDE (OPCIONAL)
• Se quiser, ative um histórico pessoal de saúde: consultas, vacinas, cirurgias, exames, procedimentos e episódios, numa linha do tempo por mês.
• Fotografe um exame, cartão de vacina ou relatório e o app preenche um rascunho da anotação, que você confere antes de salvar.
• Os medicamentos cadastrados entram sozinhos na linha do tempo, com as datas em que começaram e em que foram interrompidos.
• “Mostrar ao médico”: um resumo com os remédios em uso e o histórico do período, para a consulta, com PDF para compartilhar.
• Backup em arquivo e restauração, para trocar de aparelho sem perder nada.
• Fica desligado por padrão e tudo fica só no seu aparelho.

PRIVACIDADE
• Não precisa criar conta.
• Todos os dados ficam no seu aparelho. Nada é enviado ao desenvolvedor.
• A leitura por foto (receita ou documento), opcional, envia a foto só para transcrição, depois que você autoriza, e não a guarda.
• Sem anúncios.

O Cuidar é uma ferramenta de apoio à rotina. Não faz diagnóstico, não prescreve, não calcula doses nem metas e não substitui a orientação de profissionais de saúde. Não é um serviço de emergência.
```

### Novidades desta versão (1.3.0)

```
• Minha saúde (opcional, em Mais): guarde consultas, vacinas, cirurgias, exames, procedimentos e episódios numa linha do tempo. Tudo fica só no seu aparelho.
• Preencha uma anotação pela foto de um exame, cartão de vacina ou relatório, como um rascunho que você confere.
• Os medicamentos entram sozinhos na linha do tempo, com início e interrupção (e o motivo, se você anotar).
• “Mostrar ao médico”: resumo para a consulta, com PDF para compartilhar.
• Backup em arquivo e restauração em Mais → Meus dados.
• Correções e textos revisados.
```

Texto da 1.2.0 (build 10), para referência:

```
• Remédio que não é todo dia: escolha “A cada X dias” (ex.: de 14 em 14 dias) e a data da primeira dose. Os lembretes seguem só esses dias.
• Ao mudar o horário de um remédio, o lembrete do horário antigo deixa de aparecer.
• Nomes padrão de copos e refeições aparecem no idioma do app.
• Correções e textos revisados.
```

Texto da 1.1.2 (build 9), para referência:

```
• Na notificação do lembrete, “Tomei” e “Bebi” registram na hora, sem precisar abrir o app (segure o aviso para ver os botões).
• A roleta de horário (acordar, dormir, horários de remédio) agora aparece inteira acima do botão “Próximo”.
• Correções e textos revisados.
```

Texto da 1.1.1 (build 7), para referência:

```
• Cadastre um medicamento pela foto da receita ou da caixa: o app preenche um rascunho e você confere antes de salvar.
• Correções e textos revisados.
```

Texto da 1.1.0 (build 6), para referência:

```
• Cadastre um medicamento pela foto da receita ou da caixa: o app preenche um rascunho e você confere antes de salvar.
• O Cuidar agora fala inglês: segue o idioma do aparelho ou o que você escolher em Mais → Idioma.
• Unidade da dose escolhida numa lista e textos revisados.
```

Texto da 1.0 (0.1.0, build 3), para referência: “Primeira versão do Cuidar: lembretes de água e de
medicamentos, confirmação de dose pela notificação, leitura em voz alta e botão de ajuda.”

## Ficha em inglês (App Store Connect → Cuidar → Localizações → English (U.S.))

Na página da versão, clique em **Localizações** (canto superior direito) e adicione **English (U.S.)**.
Cada localização tem os próprios nome, subtítulo, palavras-chave, descrição e capturas. As URLs de
suporte e privacidade também podem ser as versões em inglês (acima).

| Campo | Valor |
|---|---|
| Nome (30) | Cuidar: Water & Med Reminders |
| Subtítulo (30) | Water and medication reminders |
| URL de suporte | `https://vendra74.github.io/WaterApp/en/` |
| URL de privacidade | `https://vendra74.github.io/WaterApp/en/privacy.html` |

### Keywords (até 100 caracteres)

```
water,hydration,medication,pill,reminder,seniors,elderly,caregiver,health,routine,alarm,dose
```

### Promotional text (até 170 caracteres)

```
Large text, easy buttons and reminders that sound on time, even on the lock screen.
```

### Description (até 4000 caracteres)

```
Cuidar helps you keep up with your hydration routine and remember your medications, with a simple screen, large text and easy-to-tap buttons. It was designed for older adults and for the people who care for them.

MEDICATION REMINDERS
• Add each medication with its times and dose, exactly as prescribed.
• The reminder arrives on time, even with the screen locked.
• Confirm, snooze or skip a dose with one tap, right from the notification.
• See what is still left for the day on the Today screen.
• Fill in a medication from a photo of the prescription or the box, as a draft you check before saving (optional).

WATER REMINDERS
• Choose the times and how often you want to be reminded.
• Log water with one tap and follow your day.
• Water reminders stay quiet in Do Not Disturb; medication reminders do not.

MADE TO BE EASY
• Adjustable text size and high contrast.
• Read aloud on the Today screen.
• “I need help” button that calls the contacts you choose.

MY HEALTH (OPTIONAL)
• If you want, turn on a personal health history: visits, vaccines, surgeries, tests, procedures and episodes, in a timeline by month.
• Take a photo of a test result, vaccination card or report and the app fills in a draft entry, which you check before saving.
• Your medications join the timeline on their own, with the dates they started and were stopped.
• “Show to your doctor”: a summary with current medications and the period's history for your visit, with a PDF to share.
• Backup file and restore, to change devices without losing anything.
• Off by default, and everything stays on your device only.

PRIVACY
• No account needed.
• All your data stays on your device. Nothing is sent to the developer.
• The optional photo reading (prescription or document) sends the photo for transcription only when you allow it, and does not store it.
• No ads.

Cuidar is a tool to support your routine. It does not diagnose, prescribe, calculate doses or goals, and does not replace guidance from health professionals. It is not an emergency service.
```

### What's New in This Version (1.3.0)

```
• My health (optional, in More): keep visits, vaccines, surgeries, tests, procedures and episodes in a timeline. Everything stays on your device only.
• Fill in an entry from a photo of a test result, vaccination card or report, as a draft you check.
• Your medications join the timeline on their own, with start and stop dates (and the reason, if you note it).
• “Show to your doctor”: a summary for your visit, with a PDF to share.
• Backup file and restore in More → My data.
• Fixes and revised texts.
```

Text for 1.2.0 (build 10), for reference:

```
• Medication that is not daily: choose “Every X days” (e.g. every 14 days) and the date of the first dose. Reminders follow only those days.
• When you change a medication time, the reminder for the old time no longer shows up.
• Default names of cups and meals appear in the app language.
• Fixes and revised texts.
```

Text for 1.1.2 (build 9), for reference:

```
• In the reminder notification, “Taken” and “I drank” record right away, without opening the app (press and hold the notification to see the buttons).
• The time picker (wake-up, bedtime, medication times) now shows in full above the “Next” button.
• Fixes and revised texts.
```

Text for 1.1.0/1.1.1, for reference:

```
Cuidar now speaks English: the app follows your device language, and you can pick a language in More → Language. Water and medication reminders, dose confirmation from the notification, read aloud, help button and optional medication entry from a photo of the prescription.
```

### Capturas em inglês

A localização em inglês precisa das próprias capturas (mesmos tamanhos). No app, escolha English em
Mais → Idioma e tire a mesma sequência da seção abaixo.

### Notas para a revisão em inglês (App Review Information → Notes)

```
Cuidar is a hydration and medication reminder app. No login is required; every feature works locally on the device and reminders use local notifications. The app does not diagnose, prescribe or calculate doses or goals; times and amounts are always entered by the person. To test: finish the initial questions, add a medication with a time a few minutes ahead and allow notifications. The Time Sensitive Notifications entitlement is used only for the medication reminder, so it sounds even in Focus mode; the water reminder does not use that level. The optional "Fill in from a photo" features (prescription, and health documents in the optional My health module) send the photo to our server and to Anthropic's API for transcription only after the user consents; the image is not stored. The My health module is a personal health history kept on the device only (off by default, More → My health); it does not interpret documents or give any medical advice, and its "Show to your doctor" summary and PDF are generated on the device.
```

## Capturas de tela

A Apple exige pelo menos as do iPhone de 6,9" (1320 × 2868 px, por exemplo iPhone 17 Pro Max) e
aceita que elas sejam reaproveitadas para os tamanhos menores.

**iPad:** `supportsTablet` está desligado em `app.config.ts` desde o build 3 (06/10/2026): o layout nunca
foi validado em tablet e a Apple exigiria capturas de iPad 13". Para voltar a oferecer iPad, religue a
opção, valide o layout e envie as capturas de iPad.

Sugestão de sequência (3 a 6 imagens, tiradas no próprio iPhone com o build do TestFlight):

1. Tela **Hoje** com um lembrete de água e um medicamento pendente.
2. Notificação de medicamento na tela bloqueada com os botões “Tomei” e “Lembrar depois”.
3. Tela **Medicamentos** com dois ou três cadastrados.
4. Tela **Histórico**.
5. Tela **Hoje** com letras grandes ligadas (Perfil → acessibilidade).

Não use dados reais de pessoas; nomes de medicamentos genéricos (por exemplo, “Vitamina D”) evitam
qualquer leitura como recomendação.

## Privacidade do app (App Store Connect → Privacidade do app)

A versão 1.0 (build 3, sem leitura de receita por foto) foi declarada como “Dados não coletados”.
**A partir da 1.1.0 (build 5)**, que inclui a leitura de receita por foto (PR #20), o app envia a foto ao
servidor quando a pessoa autoriza, então refaça o questionário **antes de enviar para revisão** (a seção
Privacidade do app fica fora da versão e vale para a ficha inteira; a Apple exige que esteja coerente com o
build enviado):

- **Você ou seus parceiros terceirizados coletam dados deste app?** Sim.
- **Fotos ou vídeos** → usados para **Funcionalidade do app** → **não** vinculados à identidade do
  usuário → **não** usados para rastreamento. Justificativa: a foto da receita é enviada só para
  transcrição, com sessão anônima, e não é guardada.
- Nenhuma outra categoria (sem conta, sem análise de uso, sem anúncios). Se a Apple perguntar por
  “Informações de saúde”, a resposta continua “não”: o conteúdo da foto não é guardado nem
  vinculado à pessoa; só ficam um identificador anônimo e a data da leitura.
- **1.3.0 (Minha saúde):** as respostas não mudam. O histórico de saúde, as fotos anexadas, o PDF e o
  backup ficam só no aparelho (nada passa pelo desenvolvedor). A leitura de documentos por foto é o mesmo
  fluxo da receita (Fotos → Funcionalidade do app, não vinculadas, sem rastreamento), com consentimento
  próprio em Mais → Meus dados.
- A política de privacidade (PT e EN) já descreve esse envio; as respostas equivalentes da Play estão em
  [PLAY-STORE.md](PLAY-STORE.md).
- Se uma versão futura ativar o compartilhamento com cuidador (Supabase), refaça o questionário de
  novo: passaria a coletar “Informações de saúde” e “Informações de contato”, vinculadas ao usuário.

## Informações para a revisão (App Review Information)

- **Login necessário:** não.
- **Contato:** seu nome, telefone e e-mail.
- **Notas (colar):**

```
O Cuidar é um app de lembretes de hidratação e de medicamentos. Não exige login; todos os recursos funcionam localmente no aparelho e os lembretes usam notificações locais. O app não faz diagnóstico, não prescreve nem calcula doses ou metas; os horários e quantidades são sempre informados pela própria pessoa. Para testar: conclua a avaliação inicial, cadastre um medicamento com horário próximo e permita as notificações. O entitlement de Time Sensitive Notifications é usado só para o lembrete de medicamento, para que ele toque mesmo no Modo Foco; o lembrete de água não usa esse nível. Os recursos opcionais "Preencher pela foto" (receita, e documentos de saúde no módulo opcional Minha saúde) enviam a foto ao nosso servidor e à API da Anthropic só para transcrição, depois do consentimento da pessoa; a imagem não é guardada. O módulo Minha saúde é um histórico pessoal de saúde guardado só no aparelho (desligado por padrão, Mais → Minha saúde); não interpreta documentos nem dá orientação médica, e o resumo "Mostrar ao médico" e o PDF são gerados no aparelho.
```

## Distribuição não listada (opcional)

Se preferir que o app fique na App Store só por link, sem aparecer na busca, peça a distribuição não
listada **antes** de enviar para revisão, em https://developer.apple.com/support/unlisted-app-distribution/
(formulário curto explicando o público restrito). Depois de aprovada, a opção aparece em
*Pricing and Availability*. A revisão é a mesma da publicação normal.

## Criptografia

`ITSAppUsesNonExemptEncryption = false` já está no build (ver `app.config.ts`), então o App Store
Connect não pergunta sobre exportação de criptografia.

## Envio

1. Em **Distribuição → iOS App → 1.0 Preparar para envio**, preencha os campos acima, envie as capturas
   e escolha o build 3 ou mais recente (os builds 1 e 2 ainda declaram iPad).
2. Preencha **Privacidade do app** e **Classificação etária**.
3. Em **Lançamento da versão**, escolha “Lançar manualmente” se quiser controlar o dia.
4. Clique em **Adicionar para revisão** e depois **Enviar para revisão**. A revisão costuma levar de 1 a
   3 dias; respostas da Apple chegam por e-mail e na página do app.
5. Se a Apple pedir algo (por exemplo, uma mudança na descrição), responda pelo **Resolution Center** na
   mesma página.

## Depois da publicação

- Cada versão nova precisa de `version` novo (`1.1.0`, `1.2.0`…) em `app.config.ts`, além de
  `ios.buildNumber` maior, e passa pela revisão de novo (geralmente mais rápida).
- O TestFlight continua servindo para testar o build seguinte antes de publicá-lo.
- A Play Store tem o próprio material em [PLAY-STORE.md](PLAY-STORE.md).

## Atualizar a versão publicada

Quem já tem o app recebe a versão nova pela App Store (automático, se a pessoa deixou atualizações
automáticas ligadas). O fluxo, a cada versão:

1. **No código:** suba `version` em `app.config.ts` (e em `package.json`) e `ios.buildNumber` para um
   número ainda não usado no App Store Connect. A 1.1.0 usa o build 6 (o 4 foi um build local do Xcode; o 5 foi rejeitado, ver o topo); a 1.1.1 usa o 7; a 1.1.2 usa o 9 (o 8 foi enviado e trocado pelo 9 antes da revisão); a 1.2.0 usa o 10; a 1.3.0 usa o 11. Uma versão já aprovada não aceita build novo: para corrigir algo depois da aprovação, suba o `version` (ex.: 1.1.1).
2. **Build no Mac:** gere o archive a partir da `main` (ver [TESTFLIGHT.md](TESTFLIGHT.md)) e envie ao
   App Store Connect. O build aparece em TestFlight em alguns minutos, depois de processar. Se o
   build for feito num clone novo, copie antes o `.env` do projeto para ele: sem as credenciais do
   Supabase a leitura por foto fica fora do app (o build 5 saiu assim). Confira no TestFlight, antes
   de enviar para revisão, que Medicamentos → Novo mostra “Preencher pela foto” e que, com Minha saúde
   ativado, Anotar mostra “Preencher pela foto do documento”.
3. **No App Store Connect:** em **Distribuição → iOS App**, clique em **+** ao lado de “iOS App” e
   informe a versão (`1.1.0`). A ficha nova copia os textos da anterior; cole as “Novidades desta
   versão” acima e revise a descrição (ela ganhou os itens da foto). Adicione a localização
   **English (U.S.)** se ainda não existir, com os textos da seção em inglês e as próprias capturas.
4. **Escolha o build** novo na seção *Build* da versão.
5. **Privacidade do app:** refaça o questionário conforme a seção acima (passa a declarar Fotos).
6. **Notas de revisão:** cole o texto atualizado (já menciona a foto e o consentimento).
7. **Lançamento da versão:** “Lançar manualmente” para escolher o dia, ou automático.
8. **Adicionar para revisão → Enviar para revisão.** Atualizações costumam ser revisadas em menos
   de 24 h. Depois de aprovada, libere (ou aguarde o automático).
