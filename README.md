# BProductsUi

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Configuración de la API

La URL base viene definida por especificación; la mantuve configurada de forma centralizada en `api.config.ts` para poder cambiar de entorno o respaldarme en mocks si el servicio remoto falla.

Al probar el endpoint remoto se obtuvo `503 Service Unavailable`, lo que indica que el servicio no estaba disponible en ese momento. Para cambiar el origen de las solicitudes, edita `baseUrl` en `src/app/core/config/api.config.ts`:

- **Servicio oficial:** conserva la URL remota especificada.
- **Mock local:** configura `baseUrl` como `http://localhost:3000/ipf-msa-productosfinancieros` y asegúrate de que el mock esté ejecutándose en el puerto `3000` y exponga las rutas esperadas.

La carga de productos espera hasta 10 segundos. Durante la espera o si ocurre un
error, se pueden elegir los datos locales de prueba con el botón de respaldo.
Al reintentar la conexión, si vuelve a fallar, se muestra el error y se puede
seleccionar nuevamente el respaldo.
Estos datos no provienen de la API ni representan productos reales. La aplicación no
cambia automáticamente a un servidor mock; el cambio de `baseUrl` debe hacerse
manualmente.

Los productos guardados localmente se muestran junto con los datos de respaldo cuando
se vuelve a utilizar ese modo; no se sincronizan automáticamente con la API. El
formulario guarda localmente cuando se usa ese modo o falla el guardado remoto, y
regresa a la lista local. El botón «Agregar» abre el formulario de registro.

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
