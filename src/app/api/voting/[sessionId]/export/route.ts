import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { verifyPermission } from "@/lib/auth";
import {
  getVotingSessionById,
  getSessionResults,
  getSessionVotesLog,
} from "@/lib/db/repositories/voting.repository";
import { escapeSpreadsheetCell } from "@/utils/exportUtils";

interface RouteParams {
  params: Promise<{ sessionId: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  const auth = await verifyPermission(["voting:read", "voting:write"], { match: "any" });
  if (auth.error) return auth.error;

  const { sessionId: rawSessionId } = await params;
  const sessionId = parseInt(rawSessionId, 10);
  if (isNaN(sessionId)) {
    return NextResponse.json({ error: "ID de sessão inválido" }, { status: 400 });
  }

  const [session, results] = await Promise.all([
    getVotingSessionById(sessionId),
    getSessionResults(sessionId),
  ]);

  if (!session) {
    return NextResponse.json({ error: "Sessão de votação não encontrada" }, { status: 404 });
  }

  const votesLog = session.status === "finished" ? [] : await getSessionVotesLog(sessionId);

  const totalChoicesCast = results.reduce((sum, r) => sum + Number(r.voteCount), 0);
  const totalVoters = session.totalVotes;

  const resumoData = [
    ["Propriedade", "Valor"],
    ["ID da Sessão", session.id],
    ["Título", escapeSpreadsheetCell(session.name)],
    ["Descrição", escapeSpreadsheetCell(session.description || "—")],
    ["Tipo de Votação", escapeSpreadsheetCell(session.type)],
    ["Estado", escapeSpreadsheetCell(session.status)],
    ["Escolhas por Votante", session.maxChoices ?? 1],
    ["Início", session.startAt ? new Date(session.startAt).toISOString() : "—"],
    ["Fim", session.endAt ? new Date(session.endAt).toISOString() : "—"],
    ["Total de Votantes Distintos", totalVoters],
    ["Total de Escolhas Registadas", totalChoicesCast],
    ["Resultados Públicos", session.showResults ? "Sim" : "Não"],
    ["Data de Exportação", new Date().toISOString()],
  ];

  let lastRank = 0;
  let lastVotes: number | null = null;
  const resultadosData = results.map((r, index) => {
    const votes = Number(r.voteCount);
    if (votes !== lastVotes) {
      lastRank = index + 1;
      lastVotes = votes;
    }
    const pct = totalVoters > 0 ? ((votes / totalVoters) * 100).toFixed(2) : "0.00";
    return {
      Posição: lastRank,
      "ID da Opção": escapeSpreadsheetCell(r.nomineeId),
      "Nome / Título": escapeSpreadsheetCell(r.nomineeName),
      Descrição: escapeSpreadsheetCell(r.description || ""),
      "Votos Recebidos": votes,
      "Percentagem (%)": `${pct}%`,
    };
  });

  const wb = XLSX.utils.book_new();
  const wsResumo = XLSX.utils.aoa_to_sheet(resumoData);
  const wsResultados = XLSX.utils.json_to_sheet(resultadosData, {
    header: [
      "Posição",
      "ID da Opção",
      "Nome / Título",
      "Descrição",
      "Votos Recebidos",
      "Percentagem (%)",
    ],
  });

  wsResumo["!cols"] = [{ wch: 30 }, { wch: 50 }];
  wsResultados["!cols"] = [
    { wch: 10 },
    { wch: 25 },
    { wch: 35 },
    { wch: 40 },
    { wch: 15 },
    { wch: 15 },
  ];

  XLSX.utils.book_append_sheet(wb, wsResumo, "Resumo");
  XLSX.utils.book_append_sheet(wb, wsResultados, "Resultados");

  if (session.status !== "finished") {
    const logData = votesLog.map((log) => ({
      "Data e Hora": log.votedAt.toISOString(),
      "ID da Opção": escapeSpreadsheetCell(log.nomineeId),
      "Nome da Opção": escapeSpreadsheetCell(log.nomineeName),
    }));
    const wsLog = XLSX.utils.json_to_sheet(logData, {
      header: ["Data e Hora", "ID da Opção", "Nome da Opção"],
    });
    wsLog["!cols"] = [{ wch: 25 }, { wch: 25 }, { wch: 35 }];
    XLSX.utils.book_append_sheet(wb, wsLog, "Registo de Votos");
  }

  const excelBuffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  const sanitizedName =
    session.name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .replace(/^_+|_+$/g, "")
      .toLowerCase() || "sessao";

  return new NextResponse(excelBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="votacao_${session.id}_${sanitizedName}.xlsx"`,
    },
  });
}
