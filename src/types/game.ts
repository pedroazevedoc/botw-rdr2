/**
 * Tipagem central de domínio e estado do projeto The Best of the West.
 *
 * Regras aplicadas:
 * - TypeScript estrito (sem `any`).
 * - Conteúdo estático do jogo sempre bilíngue ({ pt, en }).
 * - IDs estáveis em kebab-case em inglês (ex.: "perfect-buck-pelt").
 * - Estado persistido no localStorage contém apenas IDs e contadores numéricos.
 */

// ---------------------------------------------------------------------------
// Internacionalização e Identificadores
// ---------------------------------------------------------------------------

export type Locale = "pt" | "en";

export type LocalizedText = Record<Locale, string>;

export type LocalizedStringList = Record<Locale, string[]>;

/** Identificador estável em kebab-case em inglês (ex.: "perfect-buck-pelt"). */
export type MaterialId = string;

/** Identificador estável em kebab-case em inglês (ex.: "legend-of-the-east-satchel"). */
export type RecipeId = string;

// ---------------------------------------------------------------------------
// Vendedores
// ---------------------------------------------------------------------------

export type VendorId = "pearson" | "trapper" | "fence";

export interface Vendor {
  id: VendorId;
  name: LocalizedText;
  description: LocalizedText;
}

// ---------------------------------------------------------------------------
// Materiais (src/data/materials.json)
// ---------------------------------------------------------------------------

/** Qualidade exigida para o material no jogo. */
export type MaterialQuality = "perfect" | "legendary" | "any";

/** Forma de entrega ou tipo do material. */
export type DeliveryType = "pelt" | "carcass" | "part" | "unique";

export interface Material {
  id: MaterialId;
  name: LocalizedText;
  /** Opcional para itens únicos de amuletos/talismãs que não vêm de caça. */
  animal?: LocalizedText;
  /** Termos alternativos para enriquecer a busca bilíngue cruzada (Fuse.js). */
  aliases?: LocalizedStringList;
  quality: MaterialQuality;
  deliveryType: DeliveryType;
  /** Opcional para itens únicos que não exigem abate de animal. */
  recommendedWeapon?: LocalizedText;
  region: LocalizedText;
  notes?: LocalizedText;
}

// ---------------------------------------------------------------------------
// Receitas (src/data/recipes.json)
// ---------------------------------------------------------------------------

/**
 * Categorias individuais de receitas.
 * Peças pertencentes a trajes completos do Armadilheiro mantêm sua categoria
 * específica e são agrupadas pelo campo opcional `outfitSet`.
 */
export type RecipeCategory =
  | "satchel"
  | "arthurs-lodging"
  | "johns-lodging"
  | "camp-tables"
  | "chuckwagon"
  | "main-campfire"
  | "scout-campfire"
  | "hat"
  | "coat"
  | "vest"
  | "chaps"
  | "boots"
  | "gloves"
  | "saddle"
  | "accessory"
  | "trinket"
  | "talisman";

export interface RecipeIngredient {
  materialId: MaterialId;
  quantity: number;
}

export interface Recipe {
  id: RecipeId;
  name: LocalizedText;
  vendor: VendorId;
  category: RecipeCategory;
  /** Nome do conjunto/traje ao qual a peça pertence (ex.: conjuntos do Armadilheiro). */
  outfitSet?: LocalizedText;
  /** Preço em dólares no jogo (0 para doações/fabricação gratuita no Pearson). */
  price: number;
  ingredients: RecipeIngredient[];
  /** Receitas que precisam ser concluídas antes (ex.: Bolsas anteriores para a Lenda do Leste). */
  prerequisiteRecipeIds?: RecipeId[];
  notes?: LocalizedText;
}

// ---------------------------------------------------------------------------
// Progresso do Usuário e Store Zustand
// ---------------------------------------------------------------------------

/**
 * Contadores persistidos por material no localStorage.
 * No RDR2, o estoque doado ao Pearson e o vendido ao Armadilheiro são independentes,
 * portanto as entregas são rastreadas separadamente por vendedor.
 */
export interface MaterialProgress {
  /** Quantidade coletada no inventário/cavalo (ainda não entregue e sujeita a perda). */
  inInventory: number;
  /** Quantidade já entregue/doada por vendedor (estoque seguro para fabricação). */
  deliveredByVendor: Partial<Record<VendorId, number>>;
}

/**
 * Fatia efetivamente persistida no localStorage pelo middleware `persist` do Zustand.
 * Armazena apenas versão do schema, IDs e contadores numéricos (nunca textos ou traduções).
 */
export interface PersistedProgressState {
  version: number;
  completedRecipeIds: RecipeId[];
  materials: Record<MaterialId, MaterialProgress>;
}

export interface BulkDeliveredUpdate {
  materialId: MaterialId;
  vendor: VendorId;
  minDelivered: number;
}

export interface DeliveredStockAdjustment {
  materialId: MaterialId;
  vendor: VendorId;
  /** Valor negativo consome estoque entregue; positivo restaura (ex.: Undo). */
  delta: number;
}

export interface BulkSyncPayload {
  completedRecipeIdsToAdd: RecipeId[];
  deliveredUpdates: BulkDeliveredUpdate[];
  deliveredAdjustments?: DeliveredStockAdjustment[];
}

/** Ações expostas pelo store Zustand de progresso. */
export interface ProgressActions {
  setHasHydrated: (hydrated: boolean) => void;
  toggleRecipeCompleted: (recipeId: RecipeId) => void;
  setRecipeCompleted: (recipeId: RecipeId, completed: boolean) => void;
  setRecipesCompletedBatch: (
    recipeIds: RecipeId[],
    completed: boolean,
    deliveredAdjustments?: DeliveredStockAdjustment[]
  ) => void;
  applyBulkSync: (payload: BulkSyncPayload) => void;
  incrementInInventory: (
    materialId: MaterialId,
    amount?: number,
    max?: number
  ) => void;
  decrementInInventory: (materialId: MaterialId, amount?: number) => void;
  incrementDelivered: (
    materialId: MaterialId,
    vendor: VendorId,
    amount?: number,
    max?: number
  ) => void;
  decrementDelivered: (
    materialId: MaterialId,
    vendor: VendorId,
    amount?: number
  ) => void;
  /** Transfere quantidade do inventário/cavalo para o estoque entregue de um vendedor específico. */
  deliverFromInventory: (
    materialId: MaterialId,
    vendor: VendorId,
    amount?: number,
    maxDelivered?: number
  ) => void;
  setMaterialProgress: (
    materialId: MaterialId,
    progress: MaterialProgress
  ) => void;
  importProgress: (data: PersistedProgressState) => void;
  resetProgress: () => void;
}

/**
 * Contrato completo do store Zustand.
 * `hasHydrated` não é persistido e evita erros de hidratação SSR ao ler do localStorage.
 */
export interface ProgressStore
  extends PersistedProgressState,
    ProgressActions {
  hasHydrated: boolean;
}

// ---------------------------------------------------------------------------
// Lista de Caça Consolidada (Visão Reversa — Tipos Derivados)
// ---------------------------------------------------------------------------

/** Status em 3 níveis exibido na Lista de Caça Consolidada. */
export type MaterialHuntingStatus = "missing" | "in-inventory" | "delivered";

/** Demanda e entregas consolidadas de um material para um vendedor específico. */
export interface VendorMaterialNeed {
  required: number;
  delivered: number;
  /** Quantidade que ainda precisa ser entregue a este vendedor: max(0, required - delivered). */
  remaining: number;
}

/**
 * Resultado calculado pelas funções puras da Visão Reversa (src/lib/).
 * Como estoques entregues são independentes por vendedor, `remainingToDeliver`
 * é a soma de `byVendor[v].remaining` em todos os vendedores, e `remainingToHunt`
 * abate `inInventory` desse total: max(0, remainingToDeliver - inInventory).
 */
export interface ConsolidatedMaterialNeed {
  materialId: MaterialId;
  totalRequired: number;
  inInventory: number;
  totalDelivered: number;
  remainingToDeliver: number;
  remainingToHunt: number;
  status: MaterialHuntingStatus;
  pendingRecipeIds: RecipeId[];
  byVendor: Partial<Record<VendorId, VendorMaterialNeed>>;
}

/** Resumo de um material cujas receitas já foram 100% fabricadas. */
export interface CraftedMaterialSummary {
  materialId: MaterialId;
  /** Total de unidades utilizadas (para lendários, consolidado como 1 por vendedor). */
  totalUnitsUsed: number;
  completedRecipeIds: RecipeId[];
  vendors: VendorId[];
}

// ---------------------------------------------------------------------------
// Backup Local (Exportar / Importar .json)
// ---------------------------------------------------------------------------

export interface ProgressBackupFile {
  schemaVersion: number;
  exportedAt: string;
  data: PersistedProgressState;
}
