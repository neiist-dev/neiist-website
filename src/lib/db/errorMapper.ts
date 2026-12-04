import { DatabaseError, ErrorCode } from "@/types/errors";

export function parseDatabaseError(error: unknown): DatabaseError {
  const dbError = error as { message?: string; code?: string };
  const message = dbError?.message ?? "";

  // Order & Product errors
  if (message.includes("Order deadline has passed"))
    return new DatabaseError(
      "O prazo de encomenda do produto já terminou",
      400,
      ErrorCode.STOCK_OVERRIDE_REQUIRED
    );

  if (message.includes("Orders have not started yet"))
    return new DatabaseError(
      "O período de encomendas ainda não começou para este produto",
      400,
      ErrorCode.STOCK_OVERRIDE_REQUIRED
    );

  if (message.includes("Insufficient variant stock"))
    return new DatabaseError(
      "Stock insuficiente para a variante selecionada",
      400,
      ErrorCode.STOCK_OVERRIDE_REQUIRED
    );

  if (message.includes("Insufficient product stock"))
    return new DatabaseError(
      "Stock insuficiente para o produto selecionado",
      400,
      ErrorCode.STOCK_OVERRIDE_REQUIRED
    );

  if (message.includes("Product") && message.includes("not found or inactive"))
    return new DatabaseError("Produto indisponível", 400);

  if (message.includes("Variant") && message.includes("not found or inactive"))
    return new DatabaseError("Variante indisponível", 400);

  if (message.includes("Product") && message.includes("not found"))
    return new DatabaseError("Produto não encontrado", 404);

  if (message.includes("Variant") && message.includes("not found"))
    return new DatabaseError("Variante não encontrada", 404);

  if (message.includes("Invalid quantity for product_id"))
    return new DatabaseError("Quantidade inválida", 400);

  if (message.includes("Only untracked products can be sold on fast-pos"))
    return new DatabaseError(
      "Apenas artigos sem controlo de stock podem ser vendidos no POS rápido",
      400
    );

  if (message.includes("is not available on channel"))
    return new DatabaseError("Produto não disponível para venda neste canal", 400);

  // POS & Shift errors
  if (
    message.includes("shift_id is required") ||
    message.includes("payment requires an active POS shift") ||
    message.includes("chk_pos_payment_shift")
  ) {
    return new DatabaseError(
      "Pagamentos no balcão (numerário ou TPA) requerem um turno de caixa ativo",
      400
    );
  }

  if (message.includes("chk_other_payment_reference"))
    return new DatabaseError("Referência / justificação obrigatória para o método Outro", 400);

  if (message.includes("Zero-amount payment is only allowed for cash or other payment methods"))
    return new DatabaseError("Pagamentos de valor 0€ só são permitidos em numerário ou Outro", 400);

  if (
    message.includes("Active shift") &&
    (message.includes("not found or closed") || message.includes("not found"))
  ) {
    return new DatabaseError(
      "O turno de caixa selecionado não foi encontrado ou já foi encerrado",
      400
    );
  }

  // Order transition & settlement errors
  if (
    message.includes("Cannot transition cancelled item") ||
    message.includes("Cannot transition delivered item") ||
    message.includes("Cannot transition paid item back to pending") ||
    message.includes("Invalid transition from") ||
    message.includes("Invalid item status transition")
  ) {
    return new DatabaseError("Transição de estado do artigo inválida", 400);
  }

  if (message.includes("and cannot be settled"))
    return new DatabaseError("A encomenda não pode ser liquidada no estado atual", 400);

  if (message.includes("Cannot cancel a delivered order"))
    return new DatabaseError("Não é possível cancelar uma encomenda já entregue", 400);

  // Discount errors
  if (message.includes("Discount code is required"))
    return new DatabaseError("Código de desconto obrigatório", 400);

  if (message.includes("Discount code not found or inactive"))
    return new DatabaseError("Código de desconto inválido ou inativo", 400);

  if (message.includes("Discount code expired"))
    return new DatabaseError("Código de desconto expirado", 400);

  if (message.includes("Discount code max uses reached"))
    return new DatabaseError("Código de desconto esgotado", 400);

  if (message.includes("Discount code not valid for user"))
    return new DatabaseError("Código de desconto não é válido para este utilizador", 400);

  if (message.includes("Discount code not applicable to these products"))
    return new DatabaseError("Código de desconto não é aplicável a estes produtos", 400);

  // Voting errors
  if (message.includes("Voting is not active for this session"))
    return new DatabaseError("A sessão de votação não está ativa", 400);

  if (message.includes("A votação ainda não começou"))
    return new DatabaseError("A votação ainda não começou", 400);

  if (message.includes("A votação já terminou"))
    return new DatabaseError("A votação já terminou", 400);

  if (message.includes("No nominees selected"))
    return new DatabaseError("Nenhuma opção selecionada", 400);

  if (message.includes("Cannot select more than"))
    return new DatabaseError("Excedeste o número máximo de escolhas permitidas", 400);

  if (message.includes("One or more selected nominees are invalid")) {
    return new DatabaseError("Opção inválida", 400);
  }

  if (message.includes("cannot be started from status"))
    return new DatabaseError("A sessão de votação já foi iniciada ou terminada", 400);

  if (message.includes("cannot be finished from status"))
    return new DatabaseError("Apenas sessões em votação podem ser terminadas", 400);

  if (message.includes("Voting session") && message.includes("not found"))
    return new DatabaseError("Sessão de votação não encontrada", 404);

  // User/Auth errors
  if (message.includes("Cannot delete user with active membership"))
    return new DatabaseError("Não é possível eliminar um utilizador com mandato ativo", 400);

  if (message.includes("Email already in use"))
    return new DatabaseError("Este email já está em uso", 409);

  // Generic Postgres codes
  if (dbError?.code === "P0001") return new DatabaseError("Pedido inválido", 400); // generic RAISE EXCEPTION

  if (dbError?.code === "23505") return new DatabaseError("Registo duplicado", 409); // Unique constraint violation

  // Fallback
  return new DatabaseError("Ocorreu um erro inesperado na base de dados.", 500);
}
