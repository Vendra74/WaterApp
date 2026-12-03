import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Nome provisório do produto. Para renomear o app, altere apenas
 * `src/config/branding.ts` (texto exibido) e as chaves abaixo (loja/sistema).
 */
const APP_DISPLAY_NAME = 'Cuidar';
const APP_SLUG = 'cuidar';
const BUNDLE_ID = 'br.com.vendra.cuidar';

/**
 * A leitura de receita por foto só existe no app se a URL e a chave pública do Supabase estiverem no
 * `.env` na hora do build (elas entram no bundle; ver src/config/env.ts). O build 5 da App Store saiu
 * de um clone sem `.env` e o recurso sumiu em silêncio, então agora a falta delas interrompe o build.
 * Para um build deliberadamente sem o recurso, defina CUIDAR_SEM_LEITURA_POR_FOTO=1.
 */
function exigirCredenciaisDaLeituraPorFoto(): void {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
  const chave = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
  const ok = url.startsWith('https://') && chave.length > 20;
  if (ok || process.env.CUIDAR_SEM_LEITURA_POR_FOTO === '1') return;
  throw new Error(
    [
      'Faltam EXPO_PUBLIC_SUPABASE_URL e/ou EXPO_PUBLIC_SUPABASE_ANON_KEY: sem elas a leitura de receita por',
      'foto não existe no app gerado. Copie o .env do projeto (ex.: ~/Documents/WaterApp/.env) para esta pasta',
      'e rode de novo, ou defina CUIDAR_SEM_LEITURA_POR_FOTO=1 para gerar um build sem o recurso de propósito.',
    ].join(' '),
  );
}

export default ({ config }: ConfigContext): ExpoConfig => {
  exigirCredenciaisDaLeituraPorFoto();
  return {
    ...config,
    name: APP_DISPLAY_NAME,
    slug: APP_SLUG,
    version: '1.3.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    scheme: APP_SLUG,
    // O app só tem paletas claras (src/ui/theme.ts). Em 'automatic', o Modo Escuro do sistema pintava
    // componentes nativos (roleta de horário, alertas, teclado) com texto claro sobre o nosso fundo claro.
    userInterfaceStyle: 'light',
    ios: {
      bundleIdentifier: BUNDLE_ID,
      // Número do build enviado ao App Store Connect/TestFlight. Cada envio precisa de um número maior
      // que o anterior (a `version` pode continuar igual). Ver docs/TESTFLIGHT.md.
      buildNumber: '11',
      // iPad desligado na primeira versão da loja: o layout nunca foi validado em tablet e a Apple
      // exigiria capturas de iPad na ficha (ver docs/APP-STORE.md).
      supportsTablet: false,
      infoPlist: {
        // O app só usa a criptografia padrão do sistema (HTTPS). Sem esta chave, o App Store Connect
        // pergunta sobre exportação de criptografia a cada build enviado.
        ITSAppUsesNonExemptEncryption: false,
        NSCameraUsageDescription:
          'A câmera é usada apenas para fotografar a embalagem ou a receita de um medicamento, ou um documento de saúde seu (exame, vacina, consulta), se você quiser.',
        NSPhotoLibraryUsageDescription:
          'O acesso às fotos é usado apenas para anexar uma imagem da embalagem ou da receita de um medicamento, ou de um documento de saúde seu.',
        UIBackgroundModes: ['fetch', 'processing'],
      },
      entitlements: {
        // Sem este entitlement o iOS trata `interruptionLevel: 'timeSensitive'` como notificação comum,
        // e o lembrete de medicamento fica calado no Modo Foco / Não Perturbe.
        'com.apple.developer.usernotifications.time-sensitive': true,
      },
    },
    android: {
      package: BUNDLE_ID,
      // Número do build enviado ao Play Console. Cada AAB enviado precisa de um número maior que o
      // anterior (a `version` pode continuar igual). Ver docs/PLAY-STORE.md.
      versionCode: 5,
      adaptiveIcon: {
        backgroundColor: '#0B5FA5',
        foregroundImage: './assets/android-icon-foreground.png',
        backgroundImage: './assets/android-icon-background.png',
        monochromeImage: './assets/android-icon-monochrome.png',
      },
      permissions: [
        'android.permission.POST_NOTIFICATIONS',
        // Lembretes de medicamento precisam de horário exato. SCHEDULE_EXACT_ALARM cobre Android 12;
        // em Android 13+ USE_EXACT_ALARM é concedida na instalação para apps de alarme/lembrete
        // (a Play Store pode pedir justificativa na revisão: ver docs/PLAY-STORE.md).
        'android.permission.SCHEDULE_EXACT_ALARM',
        'android.permission.USE_EXACT_ALARM',
        'android.permission.RECEIVE_BOOT_COMPLETED',
        'android.permission.VIBRATE',
        // Sem esta permissão o app não aparece na lista "Acesso aos modos / Não perturbe" do sistema,
        // e o canal de medicamentos não consegue ignorar o Não perturbe.
        'android.permission.ACCESS_NOTIFICATION_POLICY',
      ],
      predictiveBackGestureEnabled: false,
    },
    web: { favicon: './assets/favicon.png' },
    // Textos de permissão do iOS por idioma (InfoPlist.strings), sob a chave "ios" para o Android
    // não ganhar strings.xml sem padrão (o lint da release recusa). O padrão em `ios.infoPlist` é o
    // português; o inglês entra quando o iPhone está em inglês. Os textos do app ficam em src/i18n.
    locales: { 'pt-BR': './locales/pt-BR.json', en: './locales/en.json' },
    plugins: [
      [
        'expo-splash-screen',
        {
          image: './assets/splash-icon.png',
          imageWidth: 220,
          resizeMode: 'contain',
          backgroundColor: '#0B5FA5',
          dark: { backgroundColor: '#084780' },
        },
      ],
      ['expo-notifications', { icon: './assets/notification-icon.png', color: '#0B5FA5', defaultChannel: 'hydration' }],
      [
        'expo-build-properties',
        {
          ios: {
            // iOS 27 encerra na abertura todo app compilado com o SDK do iOS 27 (Xcode 27) que ainda usa o
            // ciclo de vida antigo (só AppDelegate). O template do Expo SDK 57 não adota as cenas (UIScene),
            // então esta opção faz o prebuild registrar o ExpoAppSceneDelegate. Foi o motivo da rejeição do
            // build 5 pela Apple (crash em iPadOS 27). Pode sair ao migrar para o SDK 58, que já traz isso.
            enableSceneSupport: true,
          },
          android: {
            // R8 nos builds de release (AAB da loja): ofusca e encolhe o código Java/Kotlin. O Play Console
            // avisou em 19/10/2026 que a versão 1.1.2 tinha 2% de ofuscação e pede ao menos 25% até fev/2027.
            // O mapeamento (mapping.txt) vai dentro do AAB, então o Console desofusca os relatórios de erro
            // sozinho. Os módulos do Expo e do React Native trazem as próprias regras de ProGuard; se algum
            // recurso quebrar só no build de loja, acrescente a regra em `extraProguardRules`.
            enableMinifyInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
          },
        },
      ],
      'expo-sqlite',
      'expo-secure-store',
      'expo-background-task',
      [
        'expo-image-picker',
        {
          cameraPermission: 'Fotografar a embalagem ou a receita de um medicamento.',
          photosPermission: 'Anexar uma imagem da embalagem ou da receita de um medicamento.',
          // Sem gravação de vídeo/áudio: evita a permissão RECORD_AUDIO no Android.
          microphonePermission: false,
        },
      ],
      'expo-system-ui',
      'expo-localization',
    ],
    extra: {
      // Identificador público do projeto no EAS (@vendra74/cuidar). Não é segredo.
      eas: { projectId: process.env.EAS_PROJECT_ID ?? '0df6abf4-c3a7-451a-8a04-ff234ea85853' },
    },
    owner: 'vendra74',
  };
};
