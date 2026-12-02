import csv
import os
import re
from datetime import date, datetime, timedelta, timezone

PLANOS = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRT = timezone(timedelta(hours=-3))
MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro',
         'novembro', 'dezembro']
LIMITE_MIN = 120
TOTAL_AUTO = 8
TOTAL_VISUAIS = 2

NOMES = {
    'moeda': 'Moeda', 'coracao': 'Coração', 'patrulheiro': 'Patrulheiro', 'perseguidor': 'Perseguidor',
    'escudo': 'Escudo', 'turbo': 'Turbo', 'menu-principal': 'Menu principal', 'menu-pausa': 'Menu de pausa',
    'recordes': 'Recordes', 'configuracoes': 'Configurações', 'painel-vida': 'Painel de vida e pontos',
    'painel-tempo': 'Painel de tempo e itens', 'chaves-portas': 'Chaves e portas', 'alavancas-grades': 'Alavancas e grades',
}
DESCRICOES = {
    'moeda': 'Soma pontos ao ser coletada e reaparece em outro ponto',
    'coracao': 'Recupera vida ao ser coletado e reaparece depois de um tempo',
    'patrulheiro': 'Inimigo que percorre uma rota de pontos e causa dano ao toque',
    'perseguidor': 'Inimigo que persegue o jogador dentro de um raio e causa dano ao toque',
    'escudo': 'Anula o próximo dano por tempo limitado',
    'turbo': 'Aumenta a velocidade do jogador por tempo limitado',
    'menu-principal': 'Menu com jogar, instruções e recordes',
    'menu-pausa': 'Menu com continuar, reiniciar a sala e sair para o menu',
    'recordes': 'Os cinco melhores resultados, salvos no navegador',
    'configuracoes': 'Volume, dificuldade e exibição de quadros por segundo, salvos no navegador',
    'painel-vida': 'Painel com a vida e a pontuação',
    'painel-tempo': 'Painel com o cronômetro da sala e os itens restantes',
    'chaves-portas': 'Chaves e portas coloridas',
    'alavancas-grades': 'Alavancas e grades',
}


def num(v):
    try:
        return float(str(v).replace(',', '.'))
    except (TypeError, ValueError):
        return float('nan')


def br(v, casas=1):
    if v is None or v != v:
        return '—'
    return f'{v:.{casas}f}'.replace('.', ',')


def pct(v):
    return '—' if v is None or v != v else f'{round(v * 100):d}%'


def mediana(vals):
    vals = sorted(v for v in vals if v is not None and v == v)
    if not vals:
        return float('nan')
    m = len(vals) // 2
    return vals[m] if len(vals) % 2 else (vals[m - 1] + vals[m]) / 2


def efeito(razao):
    if razao != razao:
        return None
    if razao < 1:
        return f'uma redução de {round((1 - razao) * 100)}%'
    if razao > 1:
        return f'um aumento de {round((razao - 1) * 100)}%'
    return 'nenhuma diferença'


def ler_csv(caminho):
    if not os.path.exists(caminho):
        return []
    with open(caminho, encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def instante(texto):
    return datetime.fromisoformat(texto.replace('Z', '+00:00'))


def dia_local(texto):
    return instante(texto).astimezone(BRT).date()


def data_extenso(d):
    return f'{d.day} de {MESES[d.month - 1]} de {d.year}'


def periodo(dias):
    dias = sorted(set(dias))
    if not dias:
        return None
    a, b = dias[0], dias[-1]
    if a == b:
        return 'em ' + data_extenso(a)
    if (a.year, a.month) == (b.year, b.month):
        if len(dias) == 2:
            return f'em {a.day} e {b.day} de {MESES[a.month - 1]} de {a.year}'
        return f'de {a.day} a {b.day} de {MESES[a.month - 1]} de {a.year}'
    return f'de {a.day} de {MESES[a.month - 1]} a {data_extenso(b)}'


def e_lista(nomes):
    nomes = list(nomes)
    return nomes[0] if len(nomes) == 1 else ', '.join(nomes[:-1]) + ' e ' + nomes[-1]


def ler_sorteio(caminho):
    if not os.path.exists(caminho):
        return None, []
    texto = open(caminho, encoding='utf-8').read()
    semente = re.search(r'^semente=(\d+)', texto, re.M)
    linhas = texto[texto.index('posicao,par,'):].strip().splitlines()
    modulos = []
    for linha in csv.DictReader(linhas):
        gemeo = linha['gemeo_sem_ia']
        modulos.append({'posicao': int(linha['posicao']), 'par': linha['par'], 'gemeo': gemeo,
                        'alvo': f"{linha['par']}-{gemeo}"})
    return (semente.group(1) if semente else None), modulos


def ler_ia(pasta):
    por_alvo = {}
    for linha in ler_csv(os.path.join(pasta, 'resultados.csv')):
        if linha['situacao'] not in ('concluida', 'limite'):
            continue
        por_alvo[linha['alvo']] = {
            'limite': linha['situacao'] == 'limite', 'inicio': linha['inicio'],
            't': num(linha['t_min']), 'te': num(linha['te_min']), 'tc': num(linha['tc_min']),
            'rodadas': num(linha['rodadas']), 'acerto': num(linha['acerto_entrega']), 'total_auto': num(linha['total_auto']),
            'chamadas': num(linha['chamadas']), 'turnos': num(linha['turnos']), 'api_min': num(linha['api_min']),
            'custo': num(linha['custo_usd']), 'tokens_saida': num(linha['tokens_saida']), 'versao': linha['versao'],
            'commit_final': linha['commit_final'],
        }
    return por_alvo


def tempo_ativo(eventos, ate):
    total = 0.0
    desde = None
    for e in eventos:
        quando = instante(e['ts'])
        if quando > ate:
            break
        if e['evento'] in ('inicio', 'volta'):
            desde = quando
        elif e['evento'] in ('pausa', 'fim') and desde is not None:
            total += (quando - desde).total_seconds()
            desde = None
    if desde is not None:
        total += (ate - desde).total_seconds()
    return total / 60


def falhas_da_rodada(rodada):
    return [f.strip() for f in rodada['falhas'].split(' | ') if f.strip()]


def ler_manual(pasta):
    eventos = ler_csv(os.path.join(pasta, 'eventos.csv'))
    rodadas = ler_csv(os.path.join(pasta, 'rodadas.csv'))
    por_alvo = {}
    for alvo in dict.fromkeys(e['alvo'] for e in eventos):
        evs = sorted((e for e in eventos if e['alvo'] == alvo), key=lambda e: instante(e['ts']))
        marca = {e['evento']: e for e in evs}
        if 'fim' not in marca or 'entrega' not in marca:
            continue
        t = tempo_ativo(evs, instante(marca['fim']['ts']))
        te = tempo_ativo(evs, instante(marca['entrega']['ts']))
        rods = sorted((r for r in rodadas if r['alvo'] == alvo), key=lambda r: int(r['rodada']))
        primeira = falhas_da_rodada(rods[0]) if rods else None
        ultima = falhas_da_rodada(rods[-1]) if rods else None
        nan = float('nan')
        por_alvo[alvo] = {
            'inicio': marca['inicio']['ts'], 'dia': dia_local(marca['inicio']['ts']), 't': t, 'te': te, 'tc': t - te,
            'limite': t > LIMITE_MIN,
            'rodadas': float(len(rods)) if rods else nan,
            'acerto': float(TOTAL_AUTO - sum(f.startswith('R') for f in primeira)) if rods else nan,
            'visuais_entrega': float(TOTAL_VISUAIS - sum(f.startswith('V') for f in primeira)) if rods else nan,
            'visuais_final': float(TOTAL_VISUAIS - sum(f.startswith('V') for f in ultima)) if rods else nan,
            'percebido': num(marca.get('percepcao-tempo', {}).get('valor')),
            'sessoes_ia': num(marca.get('auditoria-sem-ia', {}).get('valor')),
        }
    for linha in ler_csv(os.path.join(pasta, 'tempos_informados.csv')):
        if linha['alvo'] in por_alvo:
            continue
        t = num(linha['segundos']) / 60
        por_alvo[linha['alvo']] = {'dia': date.fromisoformat(linha['feito_em']), 't': t, 'limite': t > LIMITE_MIN,
                                   'informado': True}
    return por_alvo


def ultima_por_chave(linhas, *campos):
    saida = {}
    for linha in linhas:
        saida[tuple(linha[c] for c in campos)] = linha
    return saida


class Dados:
    def __init__(self, raiz=PLANOS, usar=True):
        self.raiz = raiz
        self.usar = usar
        self.semente, modulos = ler_sorteio(os.path.join(raiz, 'manual', 'sorteio.txt'))
        self.piloto = next((m for m in modulos if m['posicao'] == 0), None)
        self.amostra = sorted((m for m in modulos if m['posicao'] >= 1), key=lambda m: m['posicao'])
        self.ia = ler_ia(os.path.join(raiz, 'ia-autonoma', 'resultados')) if usar else {}
        self.manual = ler_manual(os.path.join(raiz, 'manual')) if usar else {}
        final = os.path.join(raiz, 'avaliacao-final')
        self.visuais_agente = ultima_por_chave(ler_csv(os.path.join(final, 'visuais_agente.csv')), 'alvo', 'versao') if usar else {}
        self.metricas = ultima_por_chave(ler_csv(os.path.join(final, 'metricas.csv')), 'alvo', 'condicao') if usar else {}
        self.interacao = ultima_por_chave(ler_csv(os.path.join(final, 'interacao.csv')), 'alvo', 'condicao') if usar else {}
        self.valores = self.calcular_valores()

    @staticmethod
    def nome(m):
        return NOMES.get(m['gemeo'], m['gemeo'])

    def execucao(self, alvo, condicao):
        return (self.ia if condicao == 'agente' else self.manual).get(alvo, {})

    def completo(self):
        return bool(self.amostra) and all(m['alvo'] in self.ia and m['alvo'] in self.manual for m in self.amostra)

    def qualidade(self, alvo, condicao):
        q = {'acerto': self.execucao(alvo, condicao).get('acerto')}
        if condicao == 'agente':
            for versao in ('entrega', 'final'):
                linha = self.visuais_agente.get((alvo, versao))
                q[f'visuais_{versao}'] = num(linha['aprovados']) if linha else None
        else:
            h = self.manual.get(alvo, {})
            q['visuais_entrega'] = h.get('visuais_entrega')
            q['visuais_final'] = h.get('visuais_final')
        met = self.metricas.get((alvo, condicao))
        if met:
            for chave in ('sloc', 'cc_max', 'cc_acima_10', 'avisos_eslint', 'duplicacao_pct'):
                q[chave] = num(met[chave])
        inter = self.interacao.get((alvo, condicao))
        if inter:
            q['interacao'] = f"{int(num(inter['atendidos']))}/{int(num(inter['total']))}"
        return q

    def calcular_valores(self):
        v = {}
        if self.semente:
            v['semente'] = self.semente
        p0 = self.ia.get(self.piloto['alvo']) if self.piloto else None
        if p0:
            v['p0_data'] = data_extenso(dia_local(p0['inicio']))
            v['p0_t_min'] = br(p0['t'], 1)
            v['p0_acerto'] = f"{int(p0['acerto'])} de {int(p0['total_auto'])}"
        if not self.amostra:
            return v
        ia = [self.ia.get(m['alvo']) for m in self.amostra]
        hu = [self.manual.get(m['alvo']) for m in self.amostra]
        if all(ia):
            v['ia_periodo'] = periodo([dia_local(a['inicio']) for a in ia])
            v['versao_claude'] = ' e '.join(sorted({a['versao'].split(' ')[0] for a in ia}))
            no_limite = [self.nome(m) for m, a in zip(self.amostra, ia) if a['limite']]
            v['ocorrencias_ia'] = ('Nenhuma tarefa do agente chegou ao limite de duas horas.' if not no_limite else
                                   f'A tarefa do módulo {e_lista(no_limite)} chegou ao limite de duas horas, e o seu tempo é, '
                                   'portanto, um mínimo.')
        if all(hu):
            v['manual_periodo'] = periodo([h['dia'] for h in hu])
            longas = [self.nome(m) for m, h in zip(self.amostra, hu) if h['limite']]
            frases = ['Nenhuma delas passou de duas horas.' if not longas else f'A tarefa do módulo {e_lista(longas)} passou de duas horas.']
            if not any(h.get('informado') for h in hu):
                com_sessao = [self.nome(m) for m, h in zip(self.amostra, hu) if h['sessoes_ia'] == h['sessoes_ia'] and h['sessoes_ia'] > 0]
                frases.insert(0, 'O cronômetro não encontrou nenhuma sessão do Claude Code no repositório durante essas tarefas.'
                              if not com_sessao else
                              f'O cronômetro encontrou sessão do Claude Code no repositório durante a tarefa do módulo {e_lista(com_sessao)}. '
                              '[[PENDENTE: motivo da sessão encontrada]]')
            v['ocorrencias_manual'] = ' '.join(frases)
        if all(ia) and all(hu):
            mr = mediana([a['t'] / h['t'] for a, h in zip(ia, hu)])
            v['mediana_razao'] = br(mr, 2)
            v['efeito_mediano'] = efeito(mr)
        return v
