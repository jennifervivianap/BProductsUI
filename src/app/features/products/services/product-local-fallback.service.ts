import { Injectable } from '@angular/core';
import { FinancialProduct } from '../../../core/models/financial-product.model';

@Injectable({
  providedIn: 'root',
})
export class ProductLocalFallbackService {
  private readonly storageKey = 'b_products_ui_local_fallback_v1';
  isLocalMode = false;

  readonly seedProducts: FinancialProduct[] = [
    {
      id: 'crd-vis-01',
      name: 'Tarjeta Visa Clásica',
      description: 'Tarjeta de crédito para compras diarias con beneficios mensuales',
      logo: 'https://www.visa.com.ec/dam/VCOM/regional/lac/SPA/Default/Pay%20With%20Visa/Tarjetas/visa-classic-400x225.jpg',
      date_release: '2026-01-15',
      date_revision: '2027-01-15',
    },
    {
      id: 'cta-aho-02',
      name: 'Cuenta de Ahorro Flexible',
      description: 'Cuenta sin costo de mantenimiento y disponibilidad inmediata',
      logo: 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png',
      date_release: '2026-02-01',
      date_revision: '2027-02-01',
    },
    {
      id: 'cdt-plz-03',
      name: 'Inversión a Plazo Fijo',
      description: 'Rendimiento programado a 12 meses con tasa competitiva',
      logo: 'https://cdn-icons-png.flaticon.com/512/3135/3135706.png',
      date_release: '2026-03-10',
      date_revision: '2027-03-10',
    },
    {
      id: 'crd-oro-04',
      name: 'Tarjeta Oro Internacional',
      description: 'Línea preferencial con acumulación de puntos en comercios afiliados',
      logo: 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png',
      date_release: '2026-01-20',
      date_revision: '2027-01-20',
    },
    {
      id: 'cta-nom-05',
      name: 'Cuenta Nómina Plus',
      description: 'Recepción de sueldo sin comisiones y transferencias digitales incluidas',
      logo: 'https://cdn-icons-png.flaticon.com/512/3135/3135706.png',
      date_release: '2026-02-12',
      date_revision: '2027-02-12',
    },
    {
      id: 'cre-per-06',
      name: 'Crédito Personal Ágil',
      description: 'Financiamiento de libre disponibilidad con cuotas fijas mensuales',
      logo: 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png',
      date_release: '2026-02-18',
      date_revision: '2027-02-18',
    },
    {
      id: 'cta-juv-07',
      name: 'Cuenta Joven Digital',
      description: 'Apertura en línea sin saldo mínimo para control de gastos diarios',
      logo: 'https://cdn-icons-png.flaticon.com/512/3135/3135706.png',
      date_release: '2026-03-01',
      date_revision: '2027-03-01',
    },
    {
      id: 'crd-pla-08',
      name: 'Tarjeta Platinum Viajes',
      description: 'Acceso a beneficios de viaje y seguros en compras internacionales',
      logo: 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png',
      date_release: '2026-03-05',
      date_revision: '2027-03-05',
    },
    {
      id: 'cdt-90d-09',
      name: 'Depósito a Plazo 90 Días',
      description: 'Inversión a corto plazo con liquidación trimestral de intereses',
      logo: 'https://cdn-icons-png.flaticon.com/512/3135/3135706.png',
      date_release: '2026-03-14',
      date_revision: '2027-03-14',
    },
    {
      id: 'cre-veh-10',
      name: 'Crédito Vehicular Smart',
      description: 'Financiamiento para vehículo nuevo o seminuevo con plazos flexibles',
      logo: 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png',
      date_release: '2026-03-22',
      date_revision: '2027-03-22',
    },
    {
      id: 'cta-emp-11',
      name: 'Cuenta Empresarial Base',
      description: 'Gestión de liquidez y pagos operativos para pequeñas empresas',
      logo: 'https://cdn-icons-png.flaticon.com/512/3135/3135706.png',
      date_release: '2026-04-02',
      date_revision: '2027-04-02',
    },
    {
      id: 'seg-vid-12',
      name: 'Seguro de Vida Protegida',
      description: 'Cobertura anual con asistencia médica y respaldo familiar',
      logo: 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png',
      date_release: '2026-04-10',
      date_revision: '2027-04-10',
    },
    {
      id: 'crd-mcg-13',
      name: 'Tarjeta Mastercard Estándar',
      description: 'Respaldo en compras locales y pagos recurrentes en suscripciones',
      logo: 'https://cdn-icons-png.flaticon.com/512/3135/3135706.png',
      date_release: '2026-04-16',
      date_revision: '2027-04-16',
    },
    {
      id: 'cta-met-14',
      name: 'Ahorro Programado Metas',
      description: 'Débitos automáticos mensuales para objetivos de mediano plazo',
      logo: 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png',
      date_release: '2026-04-21',
      date_revision: '2027-04-21',
    },
    {
      id: 'cdt-180-15',
      name: 'Depósito a Plazo 180 Días',
      description: 'Alternativa de ahorro a seis meses con tasa escalonada',
      logo: 'https://cdn-icons-png.flaticon.com/512/3135/3135706.png',
      date_release: '2026-05-01',
      date_revision: '2027-05-01',
    },
    {
      id: 'cre-edu-16',
      name: 'Crédito Educativo Futuro',
      description: 'Apoyo financiero para estudios de grado y posgrado',
      logo: 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png',
      date_release: '2026-05-08',
      date_revision: '2027-05-08',
    },
    {
      id: 'seg-tar-17',
      name: 'Protección Integral Tarjetas',
      description: 'Cobertura frente a clonación, robo o cargos no reconocidos',
      logo: 'https://cdn-icons-png.flaticon.com/512/3135/3135706.png',
      date_release: '2026-05-14',
      date_revision: '2027-05-14',
    },
    {
      id: 'cta-usd-18',
      name: 'Cuenta Corriente Corporativa',
      description: 'Operativa multiusuario con emisión de reportes y conciliación',
      logo: 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png',
      date_release: '2026-05-20',
      date_revision: '2027-05-20',
    },
    {
      id: 'cdt-360-19',
      name: 'Inversión Renta Anual',
      description: 'Depósito a 360 días con rendimiento atractivo al vencimiento',
      logo: 'https://cdn-icons-png.flaticon.com/512/3135/3135706.png',
      date_release: '2026-06-01',
      date_revision: '2027-06-01',
    },
    {
      id: 'crd-neg-20',
      name: 'Tarjeta Negocios Pyme',
      description: 'Separación de gastos operativos con corte mensual ordenado',
      logo: 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png',
      date_release: '2026-06-07',
      date_revision: '2027-06-07',
    },
    {
      id: 'cre-hip-21',
      name: 'Crédito Vivienda Hogar',
      description: 'Financiamiento hipotecario con amortización planificada',
      logo: 'https://cdn-icons-png.flaticon.com/512/3135/3135706.png',
      date_release: '2026-06-15',
      date_revision: '2027-06-15',
    },
    {
      id: 'cta-dig-22',
      name: 'Billetera y Cuenta Express',
      description: 'Operaciones rápidas desde app con alertas en tiempo real',
      logo: 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png',
      date_release: '2026-06-22',
      date_revision: '2027-06-22',
    },
  ];

  getSavedProducts(): FinancialProduct[] {
    const raw = localStorage.getItem(this.storageKey);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Los productos guardados no tienen un formato válido.');
    }
    return parsed;
  }

  getAllFallbackProducts(): FinancialProduct[] {
    const saved = this.getSavedProducts();
    const savedIds = new Set(saved.map((item) => item.id));
    const remainingSeed = this.seedProducts.filter(
      (item) => !savedIds.has(item.id)
    );
    return [...saved, ...remainingSeed];
  }

  saveLocalProduct(product: FinancialProduct): FinancialProduct[] {
    const current = this.getSavedProducts();
    const updated = [
      product,
      ...current.filter((item) => item.id !== product.id),
    ];
    localStorage.setItem(this.storageKey, JSON.stringify(updated));
    return updated;
  }

  deleteLocalProduct(id: string): FinancialProduct[] {
    const updated = this.getSavedProducts().filter((item) => item.id !== id);
    localStorage.setItem(this.storageKey, JSON.stringify(updated));
    return updated;
  }

  clearSavedProducts(): void {
    try {
      localStorage.removeItem(this.storageKey);
    } catch {
      // Ignorar error de acceso a storage
    }
  }
}