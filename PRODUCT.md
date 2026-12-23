# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Frontend React y backend Node.js en proyectos TypeScript independientes. La API utiliza SQLite.

## Users

BDM propone artículos por sucursal. Integridad de Anaquel revisa y autoriza las cargas. Etiquetas consulta las altas y bajas, el historial y el lote de etiquetas.

## Product Purpose

Gestionar artículos temporalmente no disponibles y estandarizar la señalización de anaquel durante faltantes prolongados.

## Operating Context

Captura de miércoles a lunes, revisión el martes, lote TAG el martes por la noche y señalización el miércoles. STAR cambia a 5 el estatus de la configuración del SKU por sucursal en la base de Etiquetas. PSE refleja la baja y excluye la etiqueta de la impresión. Los perfiles solo consultan las bajas.

## Capabilities and Constraints

El piloto documentado corresponde a HEB Saltillo. La demo admite todas las sucursales del Excel, según confirmó el usuario. El calendario se simula por perfil. La API valida el Excel contra el catálogo local cuando hay datos disponibles. Las cargas nuevas se guardan en el servidor. El documento Word, la presentación, las cinco capturas y el Excel originales están en ../requerimientos/.
