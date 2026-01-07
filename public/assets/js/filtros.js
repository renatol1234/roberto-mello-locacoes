class FiltroService {
    constructor() {
        this.filtrosAtivos = {
            tipos: [],
            estruturas: [],
            minAlqueires: 1,
            maxAlqueires: 100,
            maxPreco: 50000
        };
    }

    aplicarFiltros(propriedades) {
        return propriedades.filter(prop => {
            // Filtrar por tipo
            if (this.filtrosAtivos.tipos.length > 0) {
                if (!this.filtrosAtivos.tipos.includes(prop.tipo)) {
                    return false;
                }
            }

            // Filtrar por estruturas
            if (this.filtrosAtivos.estruturas.length > 0) {
                const possuiTodasEstruturas = this.filtrosAtivos.estruturas.every(
                    estrutura => prop.estruturas.includes(estrutura)
                );
                if (!possuiTodasEstruturas) return false;
            }

            // Filtrar por tamanho
            if (prop.tamanhoAlqueires < this.filtrosAtivos.minAlqueires || 
                prop.tamanhoAlqueires > this.filtrosAtivos.maxAlqueires) {
                return false;
            }

            // Filtrar por preço
            if (prop.valorMensal > this.filtrosAtivos.maxPreco) {
                return false;
            }

            return true;
        });
    }

    atualizarFiltros(novosFiltros) {
        this.filtrosAtivos = { ...this.filtrosAtivos, ...novosFiltros };
    }

    limparFiltros() {
        this.filtrosAtivos = {
            tipos: [],
            estruturas: [],
            minAlqueires: 1,
            maxAlqueires: 100,
            maxPreco: 50000
        };
    }
}

const filtroService = new FiltroService();