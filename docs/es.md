# Spotty Energie

Precios spot de electricidad en Austria (EPEX Spot): dispositivo Gladys, disparadores de escena y widget.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Spotty Energie** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración**. Los precios proceden de los datos de mercado públicos de aWATTar Austria, sin cuenta ni clave. Spotty Energie no publica una API propia: introduzca su **recargo** (ct/kWh, neto) y el **IVA** (20 % en Austria) para obtener su tarifa, y el **umbral de precio barato** (ct/kWh).

## Dispositivo

El dispositivo **Spot price Austria** tiene cinco sensores en EUR/kWh: precio actual, precio siguiente, mínimo, máximo y media del día. Se actualiza cada minuto.

## Escenas y paneles

**Disparadores**: _Precio barato alcanzado_ (precio igual o inferior a su umbral) y _Precio negativo alcanzado_, con el precio, el inicio de la franja y el nivel como variables.

**Acción**: _Actualizar los precios_, que devuelve el precio actual y el precio más bajo próximo con su franja.

**Widget**: _Precios spot_ muestra el precio actual y siguiente, un gráfico, el nivel de precio, la franja más barata próxima y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-spotty-energie/issues).
