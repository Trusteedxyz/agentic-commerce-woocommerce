<?php

declare(strict_types=1);

namespace Automattic\WooCommerce\StoreApi\Exceptions;

/**
 * Doble mínimo de la RouteException de WooCommerce (misma firma). Solo lo carga un test que corre en un
 * proceso aparte: declararla en el proceso principal cambiaría la rama «sin RouteException» de los demás.
 */
class RouteException extends \Exception
{
    /** @var array<string,mixed> */
    public array $additional_data;
    public string $error_code;

    /** @param array<string,mixed> $additional_data */
    public function __construct(string $error_code, string $message, int $http_status_code = 500, array $additional_data = [])
    {
        parent::__construct($message, $http_status_code);
        $this->error_code      = $error_code;
        $this->additional_data = $additional_data;
    }
}
