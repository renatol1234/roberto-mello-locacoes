class LocalizacaoService {
    constructor() {
        this.usuarioLat = null;
        this.usuarioLng = null;
        this.permissoes = false;
    }

    async obterLocalizacao() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject('Geolocalização não suportada pelo navegador');
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.usuarioLat = position.coords.latitude;
                    this.usuarioLng = position.coords.longitude;
                    this.permissoes = true;
                    
                    // Salvar no localStorage
                    localStorage.setItem('userLocation', JSON.stringify({
                        lat: this.usuarioLat,
                        lng: this.usuarioLng,
                        timestamp: Date.now()
                    }));
                    
                    resolve({
                        lat: this.usuarioLat,
                        lng: this.usuarioLng
                    });
                },
                (error) => {
                    let mensagem = 'Erro ao obter localização: ';
                    switch(error.code) {
                        case error.PERMISSION_DENIED:
                            mensagem += 'Permissão negada pelo usuário';
                            break;
                        case error.POSITION_UNAVAILABLE:
                            mensagem += 'Localização indisponível';
                            break;
                        case error.TIMEOUT:
                            mensagem += 'Tempo de requisição esgotado';
                            break;
                        default:
                            mensagem += 'Erro desconhecido';
                    }
                    reject(mensagem);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 0
                }
            );
        });
    }

    // Calcular distância entre duas coordenadas (Haversine formula)
    calcularDistancia(lat1, lon1, lat2, lon2) {
        const R = 6371; // Raio da Terra em km
        const dLat = this.toRad(lat2 - lat1);
        const dLon = this.toRad(lon2 - lon1);
        const a = 
            Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) * 
            Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return R * c; // Distância em km
    }

    toRad(valor) {
        return valor * Math.PI / 180;
    }

    // Ordenar propriedades por proximidade
    ordenarPorProximidade(propriedades) {
        if (!this.usuarioLat || !this.usuarioLng) {
            return propriedades;
        }

        return propriedades.map(prop => {
            if (prop.localizacao && prop.localizacao.latitude && prop.localizacao.longitude) {
                prop.distancia = this.calcularDistancia(
                    this.usuarioLat,
                    this.usuarioLng,
                    prop.localizacao.latitude,
                    prop.localizacao.longitude
                );
            } else {
                prop.distancia = null;
            }
            return prop;
        }).sort((a, b) => {
            if (a.distancia === null) return 1;
            if (b.distancia === null) return -1;
            return a.distancia - b.distancia;
        });
    }
}

// Exportar para uso global
const localizacaoService = new LocalizacaoService();